import test from "node:test";
import assert from "node:assert/strict";
import type { IntentKind, PrismaClient } from "@prisma/client";
import { submit, type Command } from "../../lib/collections/write";
import { privateSettings, version } from "../../lib/collections/rules";

type Key = { ownerId: string; kind: IntentKind };
type Mark = Key & { shipId?: string; siteId?: string };
type Event = { id: string; ownerId: string; siteId: string; visitedOn: Date | null; notes: string | null };
type Membership = { shipId: string; visitId: string };

// A rollback-capable delegate double, including the insert/update claim race.
// This checks the service contract. PostgreSQL locking and triggers need live tests.
function fixture() {
  const catalog = new Map([["X", "A"], ["Y", "A"], ["Z", "B"]]);
  let serial = 0;
  const state = {
    revisions: new Map<string, string>(), flags: { ...privateSettings },
    marks: [] as Mark[], events: [] as Event[], links: [] as Membership[],
  };
  const describe = (row: Event) => ({
    ...row, ships: state.links.filter(l => l.visitId === row.id).map(l => ({ shipId: l.shipId })),
  });
  function match(m: Mark, k: Mark) {
    return m.ownerId === k.ownerId && m.kind === k.kind && m.shipId === k.shipId && m.siteId === k.siteId;
  }
  const intent = {
    createMany({ data }: { data: Mark }) {
      if (!state.marks.some(m => match(m, data))) state.marks.push(data);
    },
    findUnique({ where }: { where: { ownerId_kind_siteId: Mark } }) {
      return state.marks.find(m => match(m, where.ownerId_kind_siteId));
    },
    deleteMany({ where }: { where: Key & { siteId?: string; shipId?: string | { in: string[] } } }) {
      const target = where.shipId;
      state.marks = state.marks.filter(m => typeof target === "object"
        ? !m.shipId || !target.in.includes(m.shipId) || m.kind !== where.kind || m.ownerId !== where.ownerId
        : !match(m, { ...where, shipId: target }));
    },
  };
  const tx = {
    userProfile: {
      findUnique({ where }: { where: { id: string } }) {
        if (where.id === "missing") return null;
        const revision = state.revisions.get(where.id);
        return { collection: revision ? { revision } : null };
      },
    },
    personalCollection: {
      createMany({ data }: { data: { ownerId: string; revision: string } }) {
        if (state.revisions.has(data.ownerId)) return { count: 0 };
        state.revisions.set(data.ownerId, data.revision);
        return { count: 1 };
      },
      updateMany({ where, data }: { where: { ownerId: string; revision: string }; data: { revision: string } }) {
        if (state.revisions.get(where.ownerId) !== where.revision) return { count: 0 };
        state.revisions.set(where.ownerId, data.revision);
        return { count: 1 };
      },
      update({ data }: { data: typeof privateSettings }) { state.flags = data; },
    },
    $queryRaw(strings: TemplateStringsArray, key: string, kind: IntentKind) {
      assert.match(strings.join("?"), /FOR SHARE/);
      if (!kind) return [{ siteId: catalog.get(key) }];
      return state.marks.filter(m => m.ownerId === key && m.kind === kind && m.shipId)
        .map(m => ({ id: m.shipId!, siteId: catalog.get(m.shipId!) }));
    },
    shipIntent: intent, siteIntent: intent,
    ship: { findUnique: ({ where }: { where: { id: string } }) => ({ siteId: catalog.get(where.id) }) },
    visit: {
      findFirst({ where }: { where: Pick<Event, "ownerId" | "id"> }) {
        const row = state.events.find(e => e.ownerId === where.ownerId && e.id === where.id);
        return row && describe(row);
      },
      findMany({ where }: { where: Omit<Event, "notes" | "id"> & { id?: { not: string } } }) {
        assert(where.visitedOn);
        return state.events.filter(e => e.ownerId === where.ownerId && e.siteId === where.siteId &&
          e.id !== where.id?.not && e.visitedOn?.getTime() === where.visitedOn?.getTime()).map(describe);
      },
      create({ data }: { data: Omit<Event, "id"> }) {
        const row = { ...data, id: "v" + ++serial };
        state.events.push(row);
        return row;
      },
      update({ where, data }: { where: Event; data: Event }) {
        const row = state.events.find(e => e.ownerId === where.ownerId && e.id === where.id);
        assert(row);
        return Object.assign(row, data);
      },
      delete({ where }: { where: Event }) {
        const row = state.events.find(e => e.ownerId === where.ownerId && e.id === where.id);
        assert(row);
        state.events = state.events.filter(e => e !== row);
        state.links = state.links.filter(l => l.visitId !== row.id);
      },
    },
    visitShip: {
      createMany({ data }: { data: Membership[] }) {
        for (const m of data) {
          const site = state.events.find(e => e.id === m.visitId)!.siteId;
          if (site !== catalog.get(m.shipId)) throw Error("membership trigger");
          if (state.links.some(l => l.visitId === m.visitId && l.shipId === m.shipId)) throw Error("duplicate");
          state.links.push(m);
        }
      },
      deleteMany({ where }: { where: { visitId: string; shipId: { in: string[] } } }) {
        state.links = state.links.filter(m => m.visitId !== where.visitId || !where.shipId.in.includes(m.shipId));
      },
    },
  };
  const db = {
    async $transaction(run: (t: typeof tx) => Promise<unknown>) {
      const before = structuredClone(state);
      // Track whether this transaction acquired the conditional claim. A losing
      // writer cannot roll back changes made by the winning transaction.
      let claimed = false;
      const track = (r: { count: number }) => { claimed = !!r.count; return r; };
      try {
        const p = tx.personalCollection;
        return await run({ ...tx, personalCollection: { ...p,
          createMany: a => track(p.createMany(a)), updateMany: a => track(p.updateMany(a)),
        } });
      } catch (e) {
        if (claimed) Object.assign(state, before);
        throw e;
      }
    },
  } as unknown as PrismaClient;
  const token = (owner = "u") => version(owner, state.revisions.get(owner));
  const send = (command: Command, owner = "u", expected = token(owner)) =>
    submit(db, async () => ({ id: owner }), expected, command);
  return { db, state, catalog, send, token };
}

const fav = { type: "intent", kind: "FAVORITE", siteId: "A", enabled: true } as const;
const clear = { type: "clearSite", kind: "FAVORITE", siteId: "A" } as const;
const visit = { type: "visit", siteId: "A", visitedOn: "2026-10-10" } as const;

test("explicit and derived intentions, cancellation, confirmed impact, other kinds and owners", async () => {
  const { state, catalog, send, token } = fixture();
  await send(fav);
  await send({ ...fav, shipId: "X" });
  await send({ ...fav, shipId: "Y" });
  await send({ ...fav, shipId: "Y", enabled: false });
  assert.equal(state.marks.length, 2);
  await send({ ...fav, enabled: false });
  assert.deepEqual(state.marks.map(m => m.shipId), ["X"]);
  await send(fav);
  await send({ ...fav, shipId: "Z", siteId: "B" });
  await send({ ...fav, shipId: "X", kind: "WANT_TO_VISIT" });
  await send({ ...fav, shipId: "X" }, "other");
  await send(visit);
  const before = structuredClone(state);
  const preview = await send(clear);
  assert.equal(preview.status, "confirmCascade");
  assert.deepEqual(preview.impact, { siteId: "A", kind: "FAVORITE", direct: true, shipIds: ["X"] });
  assert.deepEqual(state, before); // cancel by dismissing
  catalog.set("X", "B");
  catalog.set("Z", "A");
  await assert.rejects(send({ ...clear, confirm: preview.impact }), /stale/);
  assert.equal(token(), preview.version);
  await send({ ...fav, shipId: "Y" });
  await assert.rejects(send({ ...clear, confirm: preview.impact }, "u", preview.version), /stale/);
  const next = await send(clear);
  assert.equal(next.status, "confirmCascade");
  assert.deepEqual(next.impact.shipIds, ["Y", "Z"]);
  await send({ ...clear, confirm: next.impact });
  assert.deepEqual(state.marks.map(m => [m.ownerId, m.shipId, m.kind]), [
    ["u", "X", "FAVORITE"], ["u", "X", "WANT_TO_VISIT"], ["other", "X", "FAVORITE"],
  ]);
  assert.equal(state.events.length, 1);
});

test("ship entry, same-day choice, distinct owners/sites, separate visits, note union and overflow", async () => {
  const { state, send } = fixture();
  await send({ type: "visit", shipId: "X", visitedOn: visit.visitedOn, notes: "original" });
  await send(visit, "other");
  await send({ ...visit, siteId: "B" });
  const choice = await send(visit);
  assert.equal(choice.status, "choose");
  assert.equal(choice.defaultMode, "merge");
  assert.equal(choice.selected, "v1");
  assert.equal(choice.candidates.length, 1);
  await send({ ...visit, decision: { mode: "separate" } });
  const multiple = await send(visit);
  assert.equal(multiple.status, "choose");
  assert.equal(multiple.selected, null);
  assert.equal(multiple.candidates.length, 2);
  const merge = { ...visit, shipIds: ["X", "Y", "Y"], notes: "new",
    decision: { mode: "merge", targetId: "v1" } } as const;
  const input = { ...merge, shipIds: [...merge.shipIds] };
  const review = await send(input);
  assert.equal(review.status, "review");
  assert.equal(review.proposed.notes, "original\n\nnew");
  assert.equal(state.events[0].notes, "original");
  await send({ ...input, confirm: true });
  assert.equal(state.links.length, 2);
  assert.equal(state.events.length, 4);
  assert.equal(state.events[0].notes, "original\n\nnew");
  const overflow = await send({ ...input, notes: "a".repeat(2000), confirm: true });
  assert.equal(overflow.status, "review");
  assert(overflow.overflow);
  assert.equal(state.events[0].notes, "original\n\nnew");
  await assert.rejects(send({ ...input, decision: { mode: "merge", targetId: "v2" } }), /unavailable/);
  await assert.rejects(send({ ...input, decision: { mode: "merge", targetId: "v3" } }), /unavailable/);
});

test("undated repeats, edit into a matching date, saved-event merge and single-event deletion", async () => {
  const { state, send } = fixture();
  await send({ ...visit, shipIds: ["X"], notes: "one" });
  await send({ ...visit, visitedOn: null, shipIds: ["Y"], notes: "two" });
  await send({ ...visit, visitedOn: null });
  assert.equal(state.events.length, 3);
  const edit = { type: "edit", visitId: "v2", visitedOn: visit.visitedOn } as const;
  assert.equal((await send(edit)).status, "choose");
  const decision = { mode: "merge", targetId: "v1" } as const;
  const review = await send({ ...edit, decision });
  assert.equal(review.status, "review");
  assert(review.retireSource);
  await send({ ...edit, decision, confirm: true });
  assert.deepEqual(state.events.map(e => e.id), ["v1", "v3"]);
  assert.equal(state.events[0].notes, "one\n\ntwo");
  assert.deepEqual(state.links.map(l => l.shipId), ["X", "Y"]);
  assert.equal((await send({ type: "delete", visitId: "v1" })).status, "confirmDelete");
  assert.equal(state.events.length, 2);
  await send({ type: "delete", visitId: "v1", confirm: true });
  assert.deepEqual(state.events.map(e => e.id), ["v3"]);
  assert.equal(state.links.length, 0);
});

test("historical ships survive unrelated edits, invalid additions roll back, last removal retains museum", async () => {
  const { state, send, catalog } = fixture();
  await send({ ...visit, shipId: "X" });
  catalog.set("X", "B");
  const edit = { type: "edit", visitId: "v1" } as const;
  await send({ ...edit, notes: "past", shipIds: ["X", "Y"] });
  assert.equal(state.events[0].siteId, "A");
  assert.equal(state.links.length, 2);
  const before = structuredClone(state);
  await assert.rejects(send({ ...edit, notes: "overwrite", shipIds: ["Z"], confirm: true }), /unavailable/);
  assert.deepEqual(state, before);
  const remove = { ...edit, shipIds: [] };
  assert.equal((await send(remove)).status, "review");
  await send({ ...remove, confirm: true });
  assert.equal(state.links.length, 0);
  assert.equal(state.events[0].notes, "past");
  await assert.rejects(send({ ...edit, shipIds: ["X"] }), /unavailable/);
  await assert.rejects(send({ ...visit, shipId: "X" }), /stale/);
});

test("first and subsequent claim races, replays, stale forms, profile and input checks", async () => {
  const { db, send, token, state } = fixture();
  const first = token();
  await assert.rejects(submit(db, async () => { throw Error("guest"); }, first, visit), /guest/);
  await assert.rejects(send(visit, "other", first), /stale/);
  await assert.rejects(send(visit, "missing"), /unavailable/);
  for (let i = 1; i <= 2; i++) {
    const cmd = { ...visit, visitedOn: null };
    const results = await Promise.allSettled([send(cmd), send(cmd)]);
    assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
    assert.equal(state.events.length, i);
  }
  await assert.rejects(send(visit, "u", first), /stale/);
  await assert.rejects(send({ type: "delete", visitId: "v1", confirm: true }, "other"), /unavailable/);
  await assert.rejects(send({ type: "edit", visitId: "v1", notes: "x" }, "other"), /unavailable/);
  await assert.rejects(send({ ...visit, ownerId: "other" } as Command), /invalid/);
  await assert.rejects(send({ ...visit, notes: "x".repeat(2001) }), /notesTooLong/);
  await assert.rejects(send({ type: "privacy", settings: { ...privateSettings, revision: "fake" } } as Command), /invalid/);
  const settings = { ...privateSettings, visitHistoryPublic: true };
  await send({ type: "privacy", settings });
  assert.deepEqual(state.flags, settings);
  assert(!state.revisions.has("other"));
});
