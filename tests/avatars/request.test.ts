import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import { avatarRevision, type AvatarState } from "../../lib/avatars/revision";
import { avatarRequest } from "../../lib/avatars/request";
import { managedKey as parseKey, developmentPrefix as publicPrefix } from "../../lib/avatars/storage";
import { maxCropBytes } from "../../lib/avatars/crop";

const site = "http://localhost:3000";
const managedKey = (url: string | null) => parseKey(url, publicPrefix);
delete process.env.VERCEL_ENV;
process.env.NEXT_PUBLIC_SITE_URL = site;
const photo = sharp({ create: { width: 512, height: 512, channels: 3, background: "#27539b" } }).png().toBuffer();

function fixture(url: string | null = null) {
  const row: AvatarState = { id: randomUUID(), updatedAt: new Date(100), avatarUrl: url };
  const objects = new Set<string>();
  const previousKey = managedKey(url);
  if (previousKey) objects.add(previousKey);
  const state = { fail: "", invalidated: 0, uploads: 0, shared: false };
  const db = {
    userProfile: {
      findUnique: async ({ where }: { where: { id: string } }) => row.id === where.id ? { ...row } : null,
      findFirst: async ({ where }: { where: { avatarUrl: string } }) =>
        row.avatarUrl === where.avatarUrl || state.shared ? { id: row.id } : null,
      updateMany: async ({ where, data }: { where: AvatarState; data: Omit<AvatarState, "id"> }) => {
        assert.equal(where.id, row.id);
        if (state.fail === "database") throw Error();
        if (where.updatedAt !== row.updatedAt || where.avatarUrl !== row.avatarUrl) return { count: 0 };
        Object.assign(row, data);
        if (state.fail === "lost acknowledgement") throw Error();
        return { count: 1 };
      },
    },
  } as unknown as PrismaClient;
  const deps = {
    db, viewer: async () => ({ id: row.id }), invalidate: () => { state.invalidated++; },
    storage: async () => ({
      publicPrefix,
      upload: async (key: string, bytes: Buffer) => {
        assert(!objects.has(key) && !key.includes(row.id));
        assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
        if (state.fail === "upload") throw Error();
        objects.add(key);
        state.uploads++;
      },
      remove: async (key: string) => {
        if (state.fail === "cleanup") throw Error();
        assert.notEqual(publicPrefix + key, row.avatarUrl);
        objects.delete(key);
      },
    }),
  };
  const request = (body: BodyInit | null, revision = avatarRevision(row), origin = site, path = "") =>
    new Request(site + "/api/account/avatar" + path, {
      method: body === null ? "DELETE" : "PUT", body,
      headers: { origin, "if-match": revision, "content-type": "image/png" },
    });
  const save = async () => avatarRequest(request(Uint8Array.from(await photo)), deps);
  const remove = () => avatarRequest(request(null), deps);
  return { row, objects, state, deps, request, save, remove };
}

test("avatar requests must match the configured approved origin", async t => {
  const preview = "https://warship-explorer-git-v2-warship-explorer.vercel.app";
  const f = fixture();
  t.after(() => { process.env.NEXT_PUBLIC_SITE_URL = site; delete process.env.VERCEL_ENV; });
  const send = (origin: string) => avatarRequest(f.request(null, undefined, origin), f.deps);
  assert.equal((await send(preview)).status, 403);
  process.env.NEXT_PUBLIC_SITE_URL = preview;
  process.env.VERCEL_ENV = "preview";
  assert.equal((await send(site)).status, 403);
  assert.equal((await send(preview + ".example.org")).status, 403);
  assert.equal((await send(preview)).status, 200);
  process.env.NEXT_PUBLIC_SITE_URL = "https://other.vercel.app";
  assert.equal((await send(process.env.NEXT_PUBLIC_SITE_URL)).status, 403);
});

test("owner upload, replacement, replay rejection, removal and public invalidation", async () => {
  const f = fixture();
  const replay = f.request(null);
  const result = await f.save();
  assert.equal(result.status, 200);
  assert.match(result.headers.get("cache-control")!, /no-store/);
  const first = f.row.avatarUrl!;
  assert(managedKey(first));
  assert.equal((await f.save()).status, 200);
  assert.notEqual(f.row.avatarUrl, first);
  assert.deepEqual([...f.objects], [managedKey(f.row.avatarUrl)]);
  assert.equal((await f.remove()).status, 200);
  assert.equal(f.row.avatarUrl, null);
  assert.equal(f.objects.size, 0);
  assert.equal(f.state.invalidated, 3);
  assert.equal((await avatarRequest(replay, f.deps)).status, 409);
});

test("authentication, cross-owner, origin, supplied path and body checks fail closed", async () => {
  const f = fixture();
  const other = fixture();
  assert.equal((await avatarRequest(f.request(null), { ...f.deps, viewer: async () => null })).status, 401);
  assert.equal((await avatarRequest(other.request(null), f.deps)).status, 409);
  assert.equal((await avatarRequest(f.request(null, undefined, "https://other.invalid"), f.deps)).status, 403);
  assert.equal((await avatarRequest(f.request(null, undefined, site, "?key=other"), f.deps)).status, 403);
  const forged = f.request(null);
  assert.equal((await avatarRequest(new Request(forged, { body: "path" }), f.deps)).status, 400);
  for (const bad of [new Uint8Array(maxCropBytes + 1), "not PNG"]) {
    assert.equal((await avatarRequest(f.request(bad), f.deps)).status, 422);
  }
  assert.equal(f.state.uploads, 0);
  assert.equal(f.state.invalidated, 0);
});

test("simultaneous publishes leave a single winner and clean up the losing upload", async () => {
  const f = fixture();
  const results = await Promise.all([f.save(), f.save()]);
  assert.deepEqual(results.map(res => res.status).sort(), [200, 409]);
  assert.equal(f.state.uploads, 2);
  assert.deepEqual([...f.objects], [managedKey(f.row.avatarUrl)]);
  assert.equal(f.state.invalidated, 1);
});

test("upload failure, uncertain database outcome and lost commit acknowledgement", async () => {
  const previous = publicPrefix + "v1/" + randomUUID() + ".webp";
  const f = fixture(previous);
  for (const failure of ["upload", "database"]) {
    f.state.fail = failure;
    assert.equal((await f.save()).status, 503);
    assert.equal(f.row.avatarUrl, previous);
    assert(f.objects.has(managedKey(previous)!));
  }
  f.state.fail = "lost acknowledgement";
  assert.equal((await f.save()).status, 200);
  assert(f.objects.has(managedKey(f.row.avatarUrl)!));
  assert(!f.objects.has(managedKey(previous)!));
  assert.equal(f.state.invalidated, 1);
});

test("cleanup never follows external or malformed pointers, or deletes live references", async () => {
  const url = publicPrefix + "v1/" + randomUUID() + ".webp";
  for (const invalid of ["https://other.invalid/a.webp", url + "?key=bad", url + "/../other", url.replace("/v1/", "/old/")]) {
    assert.equal(managedKey(invalid), null);
    const f = fixture(invalid);
    assert.equal((await f.remove()).status, 200);
  }
  for (const shared of [true, false]) {
    const f = fixture(url);
    f.state.shared = shared;
    if (!shared) f.state.fail = "cleanup";
    assert.equal((await f.remove()).status, 200);
    assert(f.objects.has(managedKey(url)!));
    assert.equal(f.row.avatarUrl, null);
  }
});

test("per-owner limits bound concurrent and repeated work", async () => {
  const f = fixture();
  const batch = await Promise.all([f.save(), f.save(), f.save()]);
  assert.deepEqual(batch.map(res => res.status).sort(), [200, 409, 429]);
  for (let i = 0; i < 28; i++) assert.equal((await avatarRequest(f.request("bad"), f.deps)).status, 422);
  assert.equal((await f.save()).status, 429);
});
