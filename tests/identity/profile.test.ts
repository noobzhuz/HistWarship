import test from "node:test";
import assert from "node:assert/strict";
import type { PrismaClient } from "@prisma/client";
import { loadProfilePage } from "../../lib/profile-page";
import { profileFormRevision } from "../../lib/profile-form";
import { saveSettings } from "../../lib/profile-settings";
import { eligibleCover } from "../../lib/profile-cover";

const ship = { id: "salem", name: "USS Salem", slug: "uss-salem", heroImageUrl: "/images/ships/uss-salem/hero.webp" };
const flags = { bioPublic: false, joinDatePublic: false, postListPublic: false, commentListPublic: false };

const owner = { ...flags, id: "owner", username: "marina", displayName: "Marina", bio: "private bio",
  coverShipId: null, coverPositionY: 50, updatedAt: new Date(1000) };
const whereOwner = { id: owner.id, updatedAt: owner.updatedAt, username: owner.username };

function fixture(publicLists = false) {
  const calls: unknown[] = [];
  const list = async (query: unknown) => { calls.push(query); return []; };
  const db = {
    $transaction: (run: (tx: PrismaClient) => unknown) => run(db),
    personalCollection: { findUnique: async () => null },
    siteIntent: { findMany: async () => [] }, $queryRaw: async () => [],
    userProfile: {
      findUnique: async ({ where }: { where: { username: string; id?: string } }) =>
        where.id === owner.id ? owner : where.username === "marina" ? { ...flags, postListPublic: publicLists, commentListPublic: publicLists } : null,
      findFirst: async () => ({
        id: "secret-id", role: "ADMIN", email: "owner@example.invalid", displayName: "Marina",
        bio: "private bio", createdAt: new Date("2025-06-24T04:00:00Z"), coverShip: ship, coverPositionY: 74,
      }),
      updateMany: async (args: unknown) => { calls.push(args); return { count: 1 }; },
    },
    post: { findMany: list }, comment: { findMany: list },
    ship: { findUnique: async ({ where }: { where: { id: string } }) => where.id === ship.id ? ship : null },
  } as unknown as PrismaClient;
  return { db, calls };
}

test("canonical routing, unknown users, hidden navigation and direct links", async () => {
  const { db, calls } = fixture();
  for (const invalid of ["admin", "Kelvin", "absent"]) assert.equal(await loadProfilePage(db, invalid, null, {}), null);
  const guest = await loadProfilePage(db, "MARINA", null, {});
  assert.equal(guest?.username, "marina");
  assert.equal(guest?.showPosts, false);
  assert.equal(guest?.showComments, false);
  assert.doesNotMatch(JSON.stringify(guest), /private bio|2025|secret-id|ADMIN|example.invalid/);
  assert.deepEqual(await loadProfilePage(db, "marina", "other", {}), guest);
  assert.deepEqual(await loadProfilePage(db, "marina", "marina", { preview: "public" }), { ...guest, preview: true });
  for (const tab of ["posts", "comments", "invalid"]) {
    assert.equal(await loadProfilePage(db, "marina", "other", { tab }), null);
    assert.equal(await loadProfilePage(db, "marina", "marina", { tab, preview: "public" }), null);
  }
  assert.equal(calls.length, 0);
  const owner = await loadProfilePage(db, "marina", "marina", {});
  assert.equal(owner?.bio, "private bio");
  assert.equal(owner?.joined, "2025-06");
  assert.equal(calls.length, 2);
});

test("public listings use bounded queries with author, visibility and demo exclusions", async () => {
  const { db, calls } = fixture(true);
  for (const tab of ["posts", "comments"]) {
    await loadProfilePage(db, "marina", null, { tab });
    const args = JSON.stringify(calls.at(-1));
    for (const field of ["marina", "PUBLISHED", "demo-", '"take":13', tab === "posts" ? "postListPublic" : "commentListPublic"]) {
      assert(args.includes(field));
    }
  }
});

function edit(position = "0", cover = ship.id) {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    profileRevision: profileFormRevision(owner), section: "profile", displayName: "航海", bio: "Hello", position, cover,
    username: "forged", role: "ADMIN", id: "other",
  })) form.set(key, value);
  return form;
}

const auth = async () => ({ id: "owner" });

test("only the verified owner can save allowed fields, including crop and removal", async () => {
  const { db, calls } = fixture();
  await assert.rejects(saveSettings(db, async () => { throw Error("guest"); }, edit()));
  for (const position of ["", "-1", "101", "20.5", "NaN"]) assert(await saveSettings(db, auth, edit(position)));
  assert(await saveSettings(db, auth, edit("50", "missing")));
  assert.equal(eligibleCover(null), null);
  assert.equal(eligibleCover({ ...ship, heroImageUrl: "/placeholder-ship.svg" }), null);
  assert.equal(eligibleCover({ ...ship, slug: "wrong" }), null);
  assert.equal(calls.length, 0);
  for (const [pos, id] of [["0", "salem"], ["100", "salem"], ["20", ""]]) {
    assert.equal(await saveSettings(db, auth, edit(pos, id)), null);
    assert.deepEqual(calls.at(-1), {
      where: whereOwner,
      data: { bio: "Hello", displayName: "航海", coverShipId: id || null, coverPositionY: id ? Number(pos) : 50 },
    });
  }
});

test("privacy updates are explicit and independent from publication", async () => {
  const { db, calls } = fixture();
  const form = edit();
  form.set("section", "privacy");
  assert(await saveSettings(db, auth, form));
  assert.equal(calls.length, 0);
  for (const key of Object.keys(flags)) form.set(key, key === "postListPublic" ? "public" : "private");
  assert.equal(await saveSettings(db, auth, form), null);
  assert.deepEqual(calls, [{
    where: whereOwner,
    data: { ...flags, postListPublic: true },
  }]);
});
