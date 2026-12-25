import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";
import { loadDevelopmentEnv } from "../../scripts/development-env";
import { collection, history, overlay, read } from "../../lib/collections/read";
import { permissions, privateSettings, version } from "../../lib/collections/rules";
import { changeVisit } from "../../lib/collections/visits";
import { popupState } from "../../lib/collections/popup";
import { museumMarks } from "../../lib/collections/states";
import { submit, type Command } from "../../lib/collections/write";

const skip = process.env.RUN_DEV_COLLECTIONS !== "1";

test("development: relocation, historical edits, constraints and owner isolation in a rolled-back fixture", { skip }, async () => {
  const db = new PrismaClient({ datasourceUrl: loadDevelopmentEnv().DIRECT_URL });
  const [ownerId, other, a, b, x, y] = Array.from({ length: 6 }, () => randomUUID());
  const rollback = new Error("rollback synthetic catalog");
  try {
    await assert.rejects(db.$transaction(async tx => {
      await tx.userProfile.createMany({ data: [{ id: ownerId }, { id: other }] });
      await tx.personalCollection.createMany({ data: [{ ownerId }, { ownerId: other }] });
      await tx.museumSite.createMany({ data: [a, b].map(id => ({
        id, name: id, slug: id, summary: "Temporary", country: "Test", latitude: 0, longitude: 0,
      })) });
      await tx.ship.createMany({ data: [x, y].map(id => ({
        id, name: id, slug: id, summary: "Temporary", type: "OTHER", siteId: a,
      })) });
      const visit = await changeVisit(tx, ownerId, { type: "visit", shipId: x, visitedOn: "2000-02-29" });
      assert(visit.status === "saved" && visit.visitId);
      const visitId = visit.visitId;
      const second = await tx.visit.create({ data: { ownerId: other, siteId: a, notes: "untouched" } });
      await tx.shipIntent.createMany({ data: [
        { ownerId, shipId: x, kind: "FAVORITE" }, { ownerId, shipId: x, kind: "WANT_TO_VISIT" },
      ] });
      // Continue after each expected database error without committing a partial fixture.
      async function rejected(write: () => Promise<unknown>, code: string) {
        await tx.$executeRawUnsafe("SAVEPOINT integrity_case");
        await assert.rejects(write(), (error: { meta?: { code?: string } }) => error.meta?.code === code);
        await tx.$executeRawUnsafe("ROLLBACK TO SAVEPOINT integrity_case");
        await tx.$executeRawUnsafe("RELEASE SAVEPOINT integrity_case");
      }
      await rejected(() => tx.$executeRaw`UPDATE public."Visit" SET "ownerId"=${other}::uuid WHERE id=${visitId}`, "23514");
      await rejected(() => tx.$executeRaw`UPDATE public."Visit" SET "siteId"=${b} WHERE id=${visitId}`, "23514");
      await rejected(() => tx.$executeRaw`UPDATE public."VisitShip" SET "shipId"=${y} WHERE "visitId"=${visitId}`, "23514");
      await rejected(() => tx.$executeRaw`UPDATE public."VisitShip" SET "visitId"=${second.id} WHERE "visitId"=${visitId}`, "23514");
      const attach = (id: string) => tx.$executeRaw`INSERT INTO public."VisitShip" ("visitId","shipId") VALUES (${id},${x})`;
      await rejected(() => attach(visitId), "23505");
      await rejected(() => tx.$executeRaw`UPDATE public."Visit" SET notes=repeat('a',2001) WHERE id=${visitId}`, "23514");
      await rejected(() => tx.$executeRaw`UPDATE public."Visit" SET "visitedOn"='infinity' WHERE id=${visitId}`, "23514");
      await rejected(() => tx.$executeRaw`DELETE FROM public."Ship" WHERE id=${x}`, "23503");
      await rejected(() => tx.$executeRaw`UPDATE public."Ship" SET id=${randomUUID()} WHERE id=${x}`, "23503");

      await tx.ship.update({ where: { id: x }, data: { siteId: b } });
      await rejected(() => attach(second.id), "23514");
      await changeVisit(tx, ownerId, { type: "edit", visitId, notes: "historical", shipIds: [x, y] });
      const ctx = { tx, ownerId, access: permissions(privateSettings, true) };
      const states = await overlay(ctx);
      assert(states.sites[a].visited && !states.sites[a].favorite && !states.sites[a].want);
      assert(!states.sites[b].visited && states.sites[b].favorite && states.sites[b].want);
      assert(states.ships[x].visited);
      const marks = await museumMarks(tx, ownerId, ctx.access);
      assert.deepEqual(JSON.parse(JSON.stringify(marks)), { [a]: { visited: true }, [b]: { favorite: true, want: true } });
      assert.deepEqual(Object.keys(await museumMarks(tx, other, ctx.access)), [a]);
      for (let mask = 0; mask < 8; mask++) {
        const favorite = !!(mask & 1), want = !!(mask & 2), visited = !!(mask & 4);
        assert.deepEqual(await museumMarks(tx, ownerId, { favorite, want, visited }), {
          ...(visited && { [a]: { visited } }),
          ...((favorite || want) && { [b]: { ...(favorite && { favorite }), ...(want && { want }) } }),
        });
      }
      const currentPopup = await popupState(tx, ownerId, b);
      assert.deepEqual(currentPopup.museum, { favorite: true, want: true, visits: 0 });
      assert.deepEqual(currentPopup.ships[x], { favorite: true, want: true, visits: 1 });
      const originalPopup = await popupState(tx, ownerId, a);
      assert.equal(originalPopup.museum.visits, 1);
      assert.equal(originalPopup.ships[y].visits, 1);
      assert.equal(originalPopup.ships[x], undefined);
      assert.deepEqual((await popupState(tx, other, b)).ships, {});
      const past = await history(ctx, { shipId: x });
      assert.equal(past.events[0].siteId, a);
      assert.equal(past.events[0].visitedOn, "2000-02-29");
      assert.equal(past.events[0].notes, "historical");
      await changeVisit(tx, ownerId, { type: "edit", visitId, shipIds: [], confirm: true });
      assert.equal((await history(ctx, {})).events[0].shipIds.length, 0);
      await changeVisit(tx, ownerId, { type: "delete", visitId, confirm: true });
      assert.equal(await tx.visit.count({ where: { ownerId } }), 0);
      assert.deepEqual(await tx.visit.findUnique({ where: { id: second.id } }), second);
      throw rollback;
    }, { timeout: 60000 }), e => e === rollback);
    assert.equal(await db.ship.count({ where: { id: { in: [x, y] } } }), 0);
    assert.equal(await db.museumSite.count({ where: { id: { in: [a, b] } } }), 0);
    assert.equal(await db.userProfile.count({ where: { id: { in: [ownerId, other] } } }), 0);
  } finally {
    await db.$disconnect();
  }
});

test("development: concurrent service writes, cascades, merge decisions and public projections", { skip }, async () => {
  const db = new PrismaClient({ datasourceUrl: loadDevelopmentEnv().DIRECT_URL });
  const ownerId = randomUUID(), other = randomUUID();
  const username = "fixture_" + randomUUID().slice(0, 8);
  const owner = async () => ({ id: ownerId });
  const stranger = async () => ({ id: other });
  const guest = async () => null;
  const subject = { username };
  const preview = { username, preview: "public" as const };
  const list = (ctx: Parameters<typeof collection>[0]) => collection(ctx, {});
  const timeline = (ctx: Parameters<typeof history>[0]) => history(ctx, {});
  let created = false;
  try {
    // Use only read-only references to existing ships. Catalog changes are isolated above.
    const [site] = await db.$queryRaw<{ siteId: string; ships: string[] }[]>`
      SELECT "siteId", array_agg(id ORDER BY id) AS ships FROM public."Ship"
      GROUP BY "siteId" HAVING count(*) >= 2 ORDER BY "siteId" LIMIT 1`;
    const { siteId, ships: [x, y] } = site;
    await db.userProfile.createMany({ data: [{ id: ownerId, username }, { id: other }] });
    created = true;
    let token = version(ownerId);
    async function send(command: Command) {
      const result = await submit(db, owner, token, command);
      token = result.version;
      return result;
    }
    async function race(command: Command) {
      const contenders = await Promise.allSettled([submit(db, owner, token, command), submit(db, owner, token, command)]);
      const wins = contenders.filter(r => r.status === "fulfilled");
      const losses = contenders.filter(r => r.status === "rejected");
      assert.equal(wins.length, 1);
      assert.equal(losses.length, 1);
      assert.equal(losses[0].reason.code, "stale");
      assert.equal(wins[0].value.status, "saved");
      token = wins[0].value.version;
    }
    const undated = { type: "visit", siteId } as const;
    await race(undated);
    await race(undated);
    assert.equal(await db.visit.count({ where: { ownerId } }), 2);
    const visit = { type: "visit", shipId: x, visitedOn: "2024-02-29", notes: "private-one" } as const;
    const first = await send(visit);
    assert(first.status === "saved" && "visitId" in first && first.visitId);
    const visitId = first.visitId;
    const candidate = await send(visit);
    assert.equal(candidate.status, "choose");
    assert.equal(candidate.defaultMode, "merge");
    assert.equal(candidate.selected, visitId);
    const merge = {
      ...visit, notes: "private-two", shipIds: [x, y, y], decision: { mode: "merge" as const, targetId: visitId },
    };
    assert.equal((await send(merge)).status, "review");
    await race({ ...merge, confirm: true });
    const own = await read(db, owner, subject, timeline);
    assert.equal(own.result.events.length, 3);
    assert.equal(own.result.events[0].notes, "private-one\n\nprivate-two");
    assert.equal(own.result.events[0].visitedOn, visit.visitedOn);
    assert.equal(own.result.events[0].shipIds.length, 2);
    assert.equal(own.result.events[2].visitedOn, null);
    await send({ ...visit, decision: { mode: "separate" } });
    const multiple = await send(visit);
    assert.equal(multiple.status, "choose");
    assert.equal(multiple.selected, null);
    assert.equal(multiple.candidates.length, 2);
    const intent = { type: "intent", siteId, kind: "FAVORITE", enabled: true } as const;
    const theirs = await submit(db, stranger, version(other), { ...intent, shipId: x });
    await assert.rejects(submit(db, stranger, token, intent), /stale/);
    await assert.rejects(submit(db, stranger, theirs.version, { type: "delete", visitId, confirm: true }), /unavailable/);
    await assert.rejects(submit(db, stranger, theirs.version, { type: "edit", visitId, notes: "bad" }), /unavailable/);
    await send(intent);
    await send({ ...intent, shipId: x });
    await send({ ...intent, shipId: y });
    const clear = { type: "clearSite", kind: "FAVORITE", siteId } as const;
    const pending = await send(clear);
    assert.equal(pending.status, "confirmCascade");
    assert(pending.impact.direct && pending.impact.shipIds.length === 2);
    await send({ ...intent, shipId: y, enabled: false });
    await assert.rejects(submit(db, owner, pending.version, { ...clear, confirm: pending.impact }), /stale/);
    await assert.rejects(send({ ...clear, confirm: pending.impact }), /stale/);
    await send({ ...intent, shipId: x, kind: "WANT_TO_VISIT" });
    const cascade = await send(clear);
    assert.equal(cascade.status, "confirmCascade");
    await send({ ...clear, confirm: cascade.impact });
    const mine = await read(db, owner, subject, list);
    assert.deepEqual(mine.settings, privateSettings);
    assert.deepEqual(mine.result.stats.favorite, { ships: 0, museums: 0 });
    assert.deepEqual(mine.result.stats.want, { ships: 1, museums: 1 });
    assert.equal(mine.result.stats.events, 4);
    assert.equal(mine.result.stats.shipVisits, 3);
    assert.deepEqual((await read(db, stranger, { self: true }, list)).result.stats.favorite, { ships: 1, museums: 1 });

    assert.equal((await read(db, guest, subject, list)).result.total, 0);
    const flags = { ...privateSettings, visitedPublic: true, wantToVisitPublic: true };
    await send({ type: "privacy", settings: flags });
    const publicList = await read(db, stranger, subject, list);
    assert.deepEqual(publicList.result.stats, { visited: { ships: 2, museums: 1 }, want: { ships: 1, museums: 1 } });
    await assert.rejects(read(db, owner, preview, timeline), /unavailable/);
    await send({ type: "privacy", settings: { ...flags, visitHistoryPublic: true } });
    const shared = await read(db, guest, subject, timeline);
    assert.equal(shared.result.events.length, 4);
    assert.deepEqual(shared, await read(db, owner, preview, timeline));
    assert.doesNotMatch(JSON.stringify(shared), /2024|private-|notes|visitId|visitedOn|createdAt|version/);
    await send({ type: "privacy", settings: { ...flags, visitDatesPublic: true } });
    const dated = await read(db, guest, subject, list);
    assert.equal(dated.result.items[0].latest, "2024-02-29");
    assert(!("events" in dated.result.stats));
    await assert.rejects(read(db, guest, subject, timeline), /unavailable/);
    await send({ type: "privacy", settings: { ...flags, visitDatesPublic: true, visitHistoryPublic: true } });
    const sharedDays = await read(db, stranger, subject, timeline);
    assert.equal(sharedDays.result.events[0].visitedOn, "2024-02-29");
    assert.doesNotMatch(JSON.stringify(sharedDays), /private-|notes|visitId|createdAt|version/);
    assert.equal((await read(db, guest, subject, list)).result.stats.events, 4);
    await send({ type: "privacy", settings: { ...flags, visitedPublic: false, visitDatesPublic: true, visitHistoryPublic: true } });
    await assert.rejects(read(db, guest, subject, timeline), /unavailable/);
    assert.doesNotMatch(JSON.stringify(await read(db, guest, subject, list)), /visited|latest|events|private-/);
  } finally {
    try {
      if (created) {
        const where: Prisma.UserProfileWhereInput = { OR: [{ id: ownerId, username }, { id: other, username: null }] };
        assert.equal((await db.userProfile.deleteMany({ where })).count, 2);
        assert.equal(await db.personalCollection.count({ where: { ownerId: { in: [ownerId, other] } } }), 0);
      }
    } finally {
      await db.$disconnect();
    }
  }
});
