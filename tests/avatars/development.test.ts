import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Prisma, PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { Avatar } from "../../components/avatar";
import { getPublicProfile } from "../../lib/profile-data";
import { avatarRequest } from "../../lib/avatars/request";
import { avatarRevision } from "../../lib/avatars/revision";
import { bucket, developmentOrigin, developmentPrefix, managedKey as parseKey, publisher, type Publisher } from "../../lib/avatars/storage";

const managedKey = (url: string | null) => parseKey(url, developmentPrefix);

async function publicImage(url: string) {
  assert(managedKey(url));
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "image/webp");
  const bytes = Buffer.from(await response.arrayBuffer());
  const meta = await sharp(bytes).metadata();
  assert.deepEqual([meta.format, meta.width, meta.height], ["webp", 512, 512]);
  assert(!meta.exif && !meta.xmp && !meta.icc);
  await sharp(bytes).raw().toBuffer();
  return bytes;
}

// RLS can return an empty result for list/delete. Verify the actual object set separately.
async function checkAnonymousAccess(key: string, bytes: Buffer, probe: string) {
  const client = createClient(developmentOrigin, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  const files = client.storage.from(bucket);
  const listing = await files.list("v1", { search: key.slice(3) });
  assert.deepEqual(listing.data, []);
  const options = { contentType: "image/webp" };
  const insert = await files.upload(probe, bytes, options);
  const overwrite = await files.update(key, bytes, options);
  for (const result of [insert, overwrite]) {
    assert(result.error && /policy|unauthorized|permission|not found|does not exist/i.test(result.error.message));
  }
  const removal = await files.remove([key]);
  assert.deepEqual(removal.data, []);
}

async function checkAuthenticatedRole(db: PrismaClient, key: string) {
  await db.$transaction(async tx => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    const [policy] = await tx.$queryRaw<{ closed: boolean }[]>`
      SELECT NOT EXISTS (
        SELECT FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
      ) AS closed`;
    assert(policy.closed);
    await tx.$executeRaw`SET LOCAL ROLE authenticated`;
    const [access] = await tx.$queryRaw<{ enforced: boolean; canEdit: boolean }[]>`
      SELECT row_security_active('storage.objects') AS enforced,
        has_column_privilege(current_user, 'public."UserProfile"', 'avatarUrl', 'UPDATE') AS "canEdit"`;
    assert(access.enforced);
    assert(!access.canEdit);
    const visible = await tx.$queryRaw`
      SELECT 1 FROM storage.objects WHERE bucket_id = ${bucket} AND name = ${key}`;
    assert.deepEqual(visible, []);
  });
}

const mode = process.env.RUN_DEV_AVATARS;
test("development only: disposable profiles, conditional writes and retirement", {
  skip: mode !== "database" && mode !== "storage",
}, async () => {
  await import("../../scripts/require-development");
  const db = new PrismaClient({ log: [] });
  const ids = [randomUUID(), randomUUID()];
  const objects = new Set<string>();
  const attempted = new Set<string>();
  const handle = "avatar_" + randomUUID().slice(0, 12).replaceAll("-", "");
  const stored = () => db.$queryRaw<{ name: string }[]>`
      SELECT name FROM storage.objects WHERE bucket_id = ${bucket}
      AND name IN (${Prisma.join([...attempted])})`;
  const inventory = async () => {
    if (mode !== "storage" || !attempted.size) return;
    const rows = await stored();
    assert.deepEqual(rows.map(row => row.name).sort(), [...objects].sort());
  };
  let created = false;
  let storage: Publisher | undefined;
  try {
    const live = mode === "storage" ? await publisher() : undefined;
    storage = {
      publicPrefix: developmentPrefix,
      async upload(key, data) {
        assert(!objects.has(key));
        attempted.add(key);
        await live?.upload(key, data);
        objects.add(key);
      },
      async remove(key) {
        assert(objects.has(key));
        await live?.remove(key);
        objects.delete(key);
      },
    };
    await db.userProfile.createMany({ data: ids.map((id, index) => ({
      id, username: handle + index, displayName: "Avatar Test",
    })) });
    created = true;
    const read = (id: string) => db.userProfile.findUniqueOrThrow({ where: { id } });
    const crop = async (background: string) => new Blob([Uint8Array.from(await sharp({
      create: { width: 512, height: 512, channels: 3, background },
    }).png().toBuffer())], { type: "image/png" });
    const blob = await crop("#015074");
    const replacement = await crop("#ffae50");
    const origin = process.env.NEXT_PUBLIC_SITE_URL!;
    const send = (id: string | null, revision: string, body: Blob | null = blob) =>
      avatarRequest(new Request(origin + "/api/account/avatar", {
        method: body ? "PUT" : "DELETE", headers: { origin, "if-match": revision }, body,
      }), { db, viewer: async () => id ? { id } : null, storage: async () => storage!, invalidate: () => {} });
    const publicAvatar = async () => {
      const profile = await getPublicProfile(db, handle + "0");
      assert(profile);
      return renderToStaticMarkup(createElement(Avatar, { name: profile.displayName, url: profile.avatarUrl }));
    };
    const [owner, other] = ids;
    const before = await read(owner);
    const first = avatarRevision(before);
    assert.match(await publicAvatar(), />AT<\/span>/);
    assert.equal((await send(null, first)).status, 401);
    assert.equal((await send(other, first)).status, 409);
    assert.equal((await send(owner, first)).status, 200);
    const current = await read(owner);
    assert(current.avatarUrl);
    assert((await publicAvatar()).includes(current.avatarUrl));
    let original: Buffer | undefined;
    if (live) {
      original = await publicImage(current.avatarUrl);
      const probe = "v1/" + randomUUID() + ".webp";
      attempted.add(probe);
      await checkAnonymousAccess(managedKey(current.avatarUrl)!, original, probe);
      await inventory();
      await checkAuthenticatedRole(db, managedKey(current.avatarUrl)!);
      console.log("Authenticated database role has RLS, no object visibility or direct avatar edit grant.");
      console.log("Public WebP decoded. Anonymous list, insert, overwrite and delete denied.");
    }
    const revision = avatarRevision(current);
    assert.equal((await send(owner, revision, new Blob(["bad"], { type: "image/png" }))).status, 422);
    assert.equal((await read(owner)).avatarUrl, current.avatarUrl);
    const race = await Promise.all([send(owner, revision, replacement), send(owner, revision, replacement)]);
    assert.deepEqual(race.map(res => res.status).sort(), [200, 409]);
    const winner = await read(owner);
    assert(winner.avatarUrl);
    assert.notEqual(winner.avatarUrl, current.avatarUrl);
    assert.deepEqual([...objects], [managedKey(winner.avatarUrl)]);
    await inventory();
    assert((await publicAvatar()).includes(winner.avatarUrl));
    if (live) assert(!(await publicImage(winner.avatarUrl)).equals(original!));
    assert.equal((await send(other, avatarRevision(winner), null)).status, 409);
    assert.equal((await send(owner, revision, null)).status, 409);
    assert.equal((await read(owner)).avatarUrl, winner.avatarUrl);
    assert.equal((await send(owner, avatarRevision(winner), null)).status, 200);
    assert.equal((await read(owner)).avatarUrl, null);
    assert.equal((await read(other)).avatarUrl, null);
    assert.equal(objects.size, 0);
    await inventory();
    assert.match(await publicAvatar(), />AT<\/span>/);
    console.log("Replacement, stale and cross-account denial, removal and public initials passed.");
  } finally {
    try {
      if (created) {
        assert.equal((await db.userProfile.deleteMany({ where: { id: { in: ids } } })).count, 2);
        if (mode === "storage" && attempted.size) {
          for (const { name } of await stored()) objects.add(name);
        }
        for (const key of objects) await storage!.remove(key);
        await inventory();
        assert.equal(await db.userProfile.count({ where: { id: { in: ids } } }), 0);
        console.log("Verified disposable profiles and test objects absent.");
      }
    } finally {
      await db.$disconnect();
    }
  }
});
