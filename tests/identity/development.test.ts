import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { PrismaClient } from "@prisma/client";
import { loadDevelopmentEnv } from "../../scripts/development-env";
import { profileFormRevision } from "../../lib/profile-form";
import { getPublicProfile, saveIdentity } from "../../lib/profile-data";

test("development only: ownership, race, legacy privacy and database restrictions", {
  skip: process.env.RUN_DEV_IDENTITY !== "1",
}, async () => {
  const env = loadDevelopmentEnv();
  const db = new PrismaClient({ datasourceUrl: env.DIRECT_URL });
  const ids = [randomUUID(), randomUUID()];
  const handle = "member_" + randomUUID().slice(0, 8);
  const as = (id: string) => async () => ({ id });
  const form = async (id: string, username?: string) => {
    const data = new FormData();
    data.set("profileRevision", profileFormRevision(await db.userProfile.findUniqueOrThrow({ where: { id } })));
    data.set("displayName", "青海");
    if (username) data.set("username", username);
    else data.set("mode", "edit");
    return data;
  };
  let created = false;
  try {
    // One atomic insert so cleanup cannot target an existing row on collision.
    await db.userProfile.createMany({ data: ids.map(id => ({ id })) });
    created = true;
    const legacy = await db.userProfile.findUniqueOrThrow({ where: { id: ids[0] } });
    assert.equal(legacy.username, null);
    assert(legacy.bioPublic && legacy.joinDatePublic && legacy.postListPublic && legacy.commentListPublic);
    for (const username of ["abc!", "admin", "UpperCase", "xx"]) {
      await assert.rejects(db.userProfile.update({ where: { id: ids[0] }, data: { username } }), /UserProfile_username_format/);
    }
    await assert.rejects(saveIdentity(db, async () => { throw Error("guest"); }, await form(ids[0], handle)), /guest/);
    const results = await Promise.all(ids.map(async (id, i) =>
      saveIdentity(db, as(id), await form(id, i ? handle.toUpperCase() : handle))));
    assert.equal(results.filter(result => result.saved).length, 1);
    assert.equal(results.filter(result => result.error?.includes("taken")).length, 1);
    const owner = ids[results.findIndex(r => r.saved)];
    const other = ids.find(id => id !== owner)!;
    assert((await saveIdentity(db, as(owner), await form(owner, handle + "_2"))).error);
    await assert.rejects(db.userProfile.update({ where: { id: owner }, data: { username: null } }), /already claimed/);
    const forged = await form(owner);
    forged.set("id", owner);
    forged.set("displayName", "Other");
    assert((await saveIdentity(db, as(other), forged)).error);
    const where = { id: owner };
    const row = await db.userProfile.update({ where, data: { bio: "legacy text", bioPublic: false } });
    assert.deepEqual(await getPublicProfile(db, handle.toUpperCase()), {
      username: handle, displayName: "青海", avatarUrl: null, joined: row.createdAt.toISOString().slice(0, 7),
    });
    await db.userProfile.update({ where, data: { displayName: "user@example.invalid", joinDatePublic: false } });
    assert.deepEqual(await getPublicProfile(db, handle), {
      username: handle, displayName: "Community contributor", avatarUrl: null,
    });
    const draft = await form(owner);
    await db.$transaction(async tx => {
      const post = await tx.post.create({ data: { authorId: owner, title: "Fixture", body: "Fixture", status: "DRAFT" } });
      const comment = await tx.comment.create({ data: { authorId: owner, postId: post.id, body: "Fixture", status: "HIDDEN" } });
      assert((await saveIdentity(tx, as(owner), draft)).saved);
      assert.equal((await tx.post.findUniqueOrThrow({ where: { id: post.id } })).authorId, owner);
      assert.equal((await tx.comment.findUniqueOrThrow({ where: { id: comment.id } })).authorId, owner);
      throw new Error("rollback fixture");
    }, { timeout: 20000 }).catch(error => { if (error.message !== "rollback fixture") throw error; });
    assert((await saveIdentity(db, as(owner), draft)).saved);
    const saved = await db.userProfile.findUniqueOrThrow({ where });
    assert.equal(saved.username, handle);
    assert.equal(saved.bio, "legacy text");
    assert.equal(saved.displayName, "青海");
    const response = await fetch(env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/UserProfile?select=username&limit=0", {
      headers: { apikey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY }, redirect: "error",
    });
    assert([401, 403].includes(response.status));
    assert.equal((await response.json()).code, "42501");
    const [roles] = await db.$queryRaw<{ safe: boolean }[]>`
      SELECT count(*) = 2 AND bool_and(c.relrowsecurity AND NOT (
        has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
        OR has_any_column_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE')
      )) AS safe FROM pg_class c CROSS JOIN pg_roles r
      WHERE c.relnamespace='public'::regnamespace AND c.relname='UserProfile'
        AND r.rolname IN ('anon','authenticated')`;
    assert(roles.safe);
  } finally {
    try {
      if (created) assert.equal((await db.userProfile.deleteMany({ where: { id: { in: ids } } })).count, 2);
    } finally {
      await db.$disconnect();
    }
  }
});
