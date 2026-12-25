import { collectionFilters, profileCollection } from "../../lib/collections/profile";
import test from "node:test";
import assert from "node:assert/strict";
import { Prisma, type PrismaClient } from "@prisma/client";
import { catalogItems, collection, history, listing, overlay, read } from "../../lib/collections/read";
import { calendarDay, dayString, note, permissions, privateSettings, version } from "../../lib/collections/rules";
import { resolve, statistics, visibleState, type Sources } from "../../lib/collections/states";

const access = permissions(privateSettings, true);
const date = calendarDay("2024-02-29")!;
const ship = { shipId: "X", siteId: "A", kind: "FAVORITE" } as const;
const empty: Sources = { ships: [], sites: [], shipVisits: [], siteVisits: [] };

test("one museum read covers current locations without changing historical visits", async () => {
  const states = resolve({ ...empty, shipVisits: [{ id: "X" }], siteVisits: [{ id: "A" }] });
  const calls: string[][] = [];
  let shipReads = 0;
  const tx = {
    ship: { findMany() {
      shipReads++;
      return [{ id: "X", siteId: "B", slug: "ship", name: "Ship", country: null }];
    } },
    museumSite: { findMany({ where }: { where: { id: { in: string[] } } }) {
      calls.push(where.id.in);
      return where.id.in.map(id => ({ id, slug: id, name: id, country: "UK", city: id + " city" }));
    } },
  } as unknown as Prisma.TransactionClient;
  const items = await catalogItems(tx, states, { category: "visited" });
  assert.deepEqual(items.map(i => [i.record.id, i.record.city, i.record.country]), [
    ["A", "A city", "UK"], ["X", "B city", "UK"],
  ]);
  await catalogItems(tx, states, { scope: "museums" });
  await catalogItems(tx, states, { category: "favorite" });
  assert.equal(shipReads, 1);
  assert.deepEqual(calls, [["A", "B"], ["A"]]);
});

test("eight independent states, provenance, no downward or historical propagation", () => {
  for (let n = 0; n < 8; n++) {
    const favorite = !!(n & 4), want = !!(n & 2), visited = !!(n & 1);
    const states = resolve({
      ships: [...(favorite ? [ship] : []), ...(want ? [{ ...ship, kind: "WANT_TO_VISIT" as const }] : [])],
      sites: [], siteVisits: visited ? [{ id: "A" }] : [], shipVisits: visited ? [{ id: "X" }] : [],
    });
    for (const state of [states.ships.get("X"), states.sites.get("A")]) {
      assert.deepEqual(visibleState(state, access, false), { favorite, want, visited });
    }
  }
  const moved = resolve({
    ships: [{ ...ship, siteId: "B" }], sites: [{ kind: "WANT_TO_VISIT", siteId: "A" }],
    siteVisits: [{ id: "A" }], shipVisits: [{ id: "X" }],
  });
  assert.equal(moved.ships.get("X")?.want, undefined);
  assert(moved.ships.get("X")?.visited);
  assert(moved.sites.get("A")?.visited);
  assert(!moved.sites.get("A")?.favorite);
  assert(moved.sites.get("B")?.derived.has("FAVORITE"));
  assert(!moved.sites.get("B")?.visited);
});

test("mixed lists deduplicate sources, count membership and museum events independently, sort undated last", () => {
  const states = resolve({
    ships: [ship, { ...ship, shipId: "Y" }], sites: [ship],
    siteVisits: [{ id: "A", count: 3, latest: date }],
    shipVisits: [{ id: "X", count: 2, latest: date }, { id: "Y", count: 2, latest: null }],
  });
  assert.deepEqual(statistics(states, access), {
    favorite: { ships: 2, museums: 1 }, want: { ships: 0, museums: 0 }, visited: { ships: 2, museums: 1 },
    events: 3, shipVisits: 4, museumVisits: 3,
  });
  const entries = ["X", "Y"].map((id, i) => ({
    entity: "ship" as const, state: states.ships.get(id)!,
    record: { id, slug: id, name: i ? "Alfa" : "Zulu", country: i ? "US" : "UK", type: "CRUISER" as const },
  }));
  assert.equal(listing(entries, access, { category: "visited", sort: "date", limit: 1 }).items[0].id, "X");
  assert.equal(listing(entries, access, { sort: "country", offset: 1 }).items[0].id, "Y");
  assert.equal(listing(entries, access, { scope: "museums" }).total, 0);
  assert.equal(listing(entries, access, { search: "ALFA", country: "US", shipType: "CRUISER" }).total, 1);
  assert.equal(listing(entries, access, { shipType: "DESTROYER" }).total, 0);
  assert.deepEqual(statistics(resolve(empty), permissions(privateSettings, false)), {});
});

test("calendar round trips, valid leap days, nulls and Unicode note boundaries", () => {
  for (const day of [null, "0001-01-01", "2000-02-29", "2026-03-08", "2026-11-01", "9999-12-31"]) {
    assert.equal(dayString(calendarDay(day)), day);
  }
  for (const day of ["", "0000-12-01", "1900-02-29", "2024-02-30", "2023-04-31", "2025-03-01Z"]) {
    assert.throws(() => calendarDay(day));
  }
  const long = "🚢".repeat(2000);
  assert.equal(note(long), long);
  assert.throws(() => note(long + "a"), /notesTooLong/);
  assert.throws(() => note("\u0000"));
  assert.throws(() => note("\uD800"));
});

// Return extra sensitive fields deliberately. Both the SQL projection and the
// final serialized shape must respect the policy.
function database(flags: typeof privateSettings, hiddenDay: Date | null = date, hiddenCount = 7) {
  const sql: string[] = [];
  const profile = { id: "owner-secret", collection: { ...flags, revision: "revision-secret" } };
  const tx = {
    userProfile: { findUnique: () => profile },
    personalCollection: { findUnique: () => flags, findUniqueOrThrow: () => profile.collection },
    siteIntent: { findMany: () => [] },
    museumSite: { findMany: () => [{ id: "A", slug: "a", name: "A", country: "UK", city: "Port", heroImageUrl: null, ships: [] }] },
    ship: { findMany: () => [{ id: "X", slug: "x", name: "X", country: "UK", siteId: "A", type: "CRUISER" }] },
    $queryRaw(strings: TemplateStringsArray, ...args: Prisma.Sql[]) {
      const query = Prisma.sql(strings, ...args);
      sql.push(query.sql);
      if (query.sql.includes('"ShipIntent"')) {
        const marks = ["FAVORITE", "WANT_TO_VISIT"].filter(k => query.values.includes(k)).map(kind => ({ ...ship, kind }));
        return query.sql.includes("revision") ? [...marks, { shipId: null, revision: profile.collection.revision }] : marks;
      }
      if (query.sql.includes("ARRAY(")) return [{
        siteId: "A", shipIds: ["X"], total: 1, id: "event-secret", notes: "notes-secret", visitedOn: hiddenDay, createdAt: date,
      }];
      return [{ id: query.sql.includes("VisitShip") ? "X" : "A", latest: hiddenDay, hasUndated: true, count: hiddenCount, addedAt: date }];
    },
  };
  const db = {
    $transaction(run: (db: typeof tx) => unknown, options: { isolationLevel: string }) {
      assert.equal(options.isolationLevel, "RepeatableRead");
      return run(tx);
    },
  } as unknown as PrismaClient;
  return { db, sql };
}

test("all 32 settings, owner, guest, cross-account and public preview, including query-level privacy", async () => {
  for (let mask = 0; mask < 32; mask++) {
    const flags = {
      favoritesPublic: !!(mask & 1), wantToVisitPublic: !!(mask & 2), visitedPublic: !!(mask & 4),
      visitDatesPublic: !!(mask & 8), visitHistoryPublic: !!(mask & 16), mapPublic: false,
    };
    const { db, sql } = database(flags);
    const guest = async () => null;
    const owner = async () => ({ id: "owner-secret" });
    const subject = { username: "member" };
    const preview = { ...subject, preview: "public" as const };
    const load = (ctx: Parameters<typeof collection>[0]) => collection(ctx, {});
    const result = await read(db, guest, subject, load);
    assert.deepEqual(await read(db, owner, preview, load), result);
    assert.deepEqual(await read(db, async () => ({ id: "other" }), subject, load), result);
    const { stats, items } = result.result;
    const dates = flags.visitedPublic && flags.visitDatesPublic;
    const events = flags.visitedPublic && flags.visitHistoryPublic;
    assert.equal("favorite" in stats, flags.favoritesPublic);
    assert.equal("want" in stats, flags.wantToVisitPublic);
    assert.equal("visited" in stats, flags.visitedPublic);
    assert.equal("events" in stats, events);
    assert.equal("shipVisits" in stats, events);
    assert.equal(items.length, mask & 7 ? 2 : 0);
    for (const row of items) {
      assert.equal("latest" in row, dates);
      assert.equal("visits" in row, events);
      assert.equal("hasUndated" in row, dates && events);
      assert.equal("favorite" in row, flags.favoritesPublic);
      assert.equal("want" in row, flags.wantToVisitPublic);
      assert.equal("visited" in row, flags.visitedPublic);
    }
    assert.doesNotMatch(JSON.stringify(result), /secret|version|settings|addedAt|direct|derived|createdAt/);
    assert.equal(sql.some(s => s.includes("MAX(")), dates);
    assert.equal(sql.some(s => s.includes("COUNT(")), events);
    for (const query of sql.filter(s => s.includes('public."Visit"'))) {
      assert.equal(query.includes("BOOL_OR("), dates && events);
    }
    assert.equal(sql.some(s => s.includes('public."Visit"')), flags.visitedPublic);
    const timeline = (ctx: Parameters<typeof history>[0]) => history(ctx, {});
    if (events) {
      const logged = await read(db, owner, preview, timeline);
      assert.deepEqual(logged, await read(db, guest, subject, timeline));
      assert.equal("visitedOn" in logged.result.events[0], dates);
      assert.doesNotMatch(JSON.stringify(logged), /secret|notes|visitId/);
      assert.doesNotMatch(sql.at(-1)!, /v\.notes|createdAt/);
      if (!dates) {
        assert.doesNotMatch(sql.at(-1)!, /visitedOn/);
        assert.match(sql.at(-1)!, /ORDER BY\s+lower\(site\.name\),\s+v\."siteId", "shipIds"/);
      }
    } else await assert.rejects(read(db, owner, preview, timeline), /unavailable/);
    const mine = await read(db, owner, subject, timeline);
    assert.equal(mine.result.events[0].notes, "notes-secret");
    assert.equal(mine.version, version("owner-secret", "revision-secret"));
    assert.match(sql.at(-1)!, /DESC NULLS LAST/);
    const own = await read(db, owner, { self: true }, load);
    assert.equal(own.result.stats.events, 7);
    assert.equal(own.result.items[0].latest, "2024-02-29");
  }
});

test("hidden date presence and repeat totals cannot alter public responses or pagination", async () => {
  const guest = async () => null;
  const subject = { username: "member" };
  const flags = { ...privateSettings, visitedPublic: true };
  const before = database(flags);
  const after = database(flags, null, 125);
  const page = (ctx: Parameters<typeof collection>[0]) => collection(ctx, { limit: 1, offset: 1 });
  assert.deepEqual(await read(before.db, guest, subject, page), await read(after.db, guest, subject, page));
  const shared = { ...flags, visitHistoryPublic: true };
  const timeline = (ctx: Parameters<typeof history>[0]) => history(ctx, { limit: 1 });
  assert.deepEqual(await read(database(shared).db, guest, subject, timeline),
    await read(database(shared, null).db, guest, subject, timeline));
});

test("restricted filters, privacy-safe sparse overlay and bounded query count", async () => {
  const { db, sql } = database(privateSettings);
  const owner = async () => ({ id: "owner-secret" });
  const preview = { username: "member", preview: "public" as const };
  for (const query of [{ category: "want" }, { sort: "date" }, { sort: "recent" }] as const) {
    await assert.rejects(read(db, owner, preview, ctx => collection(ctx, query)), /unavailable/);
  }
  await assert.rejects(read(db, owner, preview, overlay), /unavailable/);
  await assert.rejects(read(db, async () => null, { self: true }, overlay), /unavailable/);
  const map = await read(db, owner, { self: true }, overlay);
  assert(map.result.sites.A.visited && map.result.ships.X.favorite);
  assert.doesNotMatch(JSON.stringify(map.result), /latest|visits|notes|secret|addedAt/);
  assert.equal(sql.length, 3); // plus one Prisma site-intent query
  assert.doesNotMatch(sql.join(" "), /COUNT|MAX|notes|addedAt|visitedOn/);
});

test("profile links reject hidden categories, private ordering and malformed filters", () => {
  const visitor = permissions({ ...privateSettings, wantToVisitPublic: true, visitedPublic: true }, false);
  assert.equal(collectionFilters({}, visitor)?.category, "want");
  assert.equal(collectionFilters({}, visitor)?.sort, "name");
  for (const query of [{ category: "favorite" }, { category: ["want"] }, { scope: "ship" },
    { sort: "recent" }, { category: "visited", sort: "date" }, { page: "0" }, { q: "a".repeat(151) }]) {
    assert.equal(collectionFilters(query, visitor), null);
  }
  const filters = collectionFilters({ category: "visited", scope: "ships", q: "  blyskawica ", page: "2" }, access)!;
  assert.equal(filters.offset, filters.limit);
  assert.equal(filters.sort, "recent");
  const state = resolve({ ...empty, shipVisits: [{ id: "X" }] }).ships.get("X")!;
  assert.equal(listing([{ entity: "ship", state, record: {
    id: "X", name: "ORP B\u0142yskawica", country: "Poland", slug: "x",
  } }], access, { ...filters, offset: 0 }).total, 1);
});

test("profile visibility, distinct statistics and recent event disclosure across all settings", async () => {
  for (let mask = 0; mask < 32; mask++) {
    const settings = {
      favoritesPublic: !!(mask & 1), wantToVisitPublic: !!(mask & 2), visitedPublic: !!(mask & 4),
      visitDatesPublic: !!(mask & 8), visitHistoryPublic: !!(mask & 16), mapPublic: false,
    };
    const { db, sql } = database(settings);
    const profile = await profileCollection(db, "owner-secret", false, null, "overview", {});
    const showEvents = (mask & 28) === 28;
    assert.equal(profile?.overview?.recent.length ?? 0, Number(showEvents));
    assert.equal(sql.some(query => query.includes("ARRAY(")), showEvents);
    assert.doesNotMatch(JSON.stringify(profile), /secret|createdAt|addedAt/);
    const grid = await profileCollection(db, "owner-secret", false, null, "collection", {});
    assert.equal(!!grid, !!(mask & 7));
    assert.equal(grid?.grid?.total ?? 0, mask & 7 ? 2 : 0);
    assert.equal(sql.some(query => query.includes("revision")), false);
    assert.doesNotMatch(JSON.stringify([profile, grid]), /snapshot|revision/);
    const owner = await profileCollection(db, "owner-secret", true, null, "overview", {});
    assert.equal(owner?.snapshot, version("owner-secret", "revision-secret"));
    const ownGrid = await profileCollection(db, "owner-secret", true, null, "collection", {});
    assert.equal(ownGrid?.snapshot, owner?.snapshot);
    assert.deepEqual(owner?.overview?.favorite, { ships: 1, museums: 1 });
    assert.equal(owner?.overview?.recent.length, 1);
    assert.doesNotMatch(JSON.stringify(owner), /secret/);
  }
});

test("Timeline applies all 32 visibility combinations to events, search, ordering and owner controls", async () => {
  const query = { category: "visited", view: "timeline" };
  for (let mask = 0; mask < 32; mask++) {
    const flags = {
      favoritesPublic: !!(mask & 1), wantToVisitPublic: !!(mask & 2), visitedPublic: !!(mask & 4),
      visitDatesPublic: !!(mask & 8), visitHistoryPublic: !!(mask & 16), mapPublic: false,
    };
    const { db, sql } = database(flags);
    const load = (owner: boolean, extra = {}) => profileCollection(db, "owner-secret", owner, null, "collection", { ...query, ...extra });
    const guest = await load(false);
    if (!flags.visitedPublic || !flags.visitHistoryPublic) {
      assert.equal(guest, null);
      assert.equal(sql.length, 0);
    } else {
      const timeline = guest!.timeline!;
      assert.equal(timeline.total, 1);
      assert.equal(timeline.events.length, 1);
      assert.equal("day" in timeline.events[0], flags.visitDatesPublic);
      assert.doesNotMatch(JSON.stringify(timeline), /secret|editor|notes|revision|shipIds|visitId|createdAt/);
      assert.doesNotMatch(sql[0], /v\.notes|createdAt/);
      if (!flags.visitDatesPublic) {
        assert.doesNotMatch(sql[0], /visitedOn/);
        assert.match(sql[0], /lower\(site\.name\)/);
        assert.deepEqual(guest, await profileCollection(database(flags, null).db, "owner-secret", false, null, "collection", query));
      }
      assert.equal((await load(false, { q: "NOTES-SECRET" }))?.timeline?.total, 0);
      assert.equal((await load(false, { q: "x" }))?.timeline?.total, 1);
      assert.match(sql.at(-1)!, /EXISTS[\s\S]*ORDER BY[\s\S]*LIMIT/);
    }
    const own = (await load(true))!.timeline!.events[0];
    assert.equal(own.editor?.entry.notes, "notes-secret");
    assert.equal(own.editor?.moved[0].name, "X");
    assert.equal(own.day, "2024-02-29");
    for (const bad of [{ sort: "date" }, { category: "want" }, { scope: "ships" }, { view: "bad" }]) {
      assert.equal(await load(true, bad), null);
    }
  }
});
