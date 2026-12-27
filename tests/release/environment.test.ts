import assert from "node:assert/strict";
import test from "node:test";
import { loadConfigFromFile } from "@prisma/config";
import { checkMigrationFiles, checkProductionOperation } from "../../scripts/production-migrations";
import { developmentProject, productionProject, productionSite } from "../../lib/supabase/targets";
import type { PrismaClient } from "@prisma/client";
import { changeAvatar } from "../../lib/avatars/change";
import { checkAvatarTarget, developmentPrefix, developmentStorage, managedKey, publisher } from "../../lib/avatars/storage";

const origin = "https://" + productionProject + ".supabase.co";
const host = "aws-0-us-east-1.pooler.supabase.com";
const base = "postgresql://postgres." + productionProject + ":fixture@" + host;
const migration = {
  WARSHIP_PRODUCTION_MIGRATION: productionProject, NEXT_PUBLIC_SITE_URL: productionSite,
  NEXT_PUBLIC_SUPABASE_URL: origin, DATABASE_URL: base + ":6543/postgres?pgbouncer=true&sslmode=require",
  DIRECT_URL: base + ":5432/postgres?sslmode=require",
};
const production = {
  ...migration, VERCEL_ENV: "production", NODE_ENV: "test" as const,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture", AVATAR_STORAGE_SECRET_KEY: "sb_secret_fixture",
};
const args = ["migrate", "status", "--config", "./prisma.production.config.ts"];
const deploy = [...args];
deploy[1] = "deploy";
const invalid = [
  { NEXT_PUBLIC_SITE_URL: productionSite + "/" }, { NEXT_PUBLIC_SITE_URL: "http://localhost:3000" },
  { NEXT_PUBLIC_SUPABASE_URL: origin.replace(productionProject, developmentProject) },
  { DATABASE_URL: migration.DATABASE_URL.replace(productionProject, developmentProject) },
  { DIRECT_URL: migration.DIRECT_URL.replace(productionProject, developmentProject) },
  { DATABASE_URL: migration.DATABASE_URL.replace(host, host + ".example.invalid") },
  { DATABASE_URL: migration.DATABASE_URL.replace("6543", "5432") },
  { DATABASE_URL: migration.DATABASE_URL + "&host=other" },
  { DIRECT_URL: migration.DIRECT_URL + "&schema=other" },
  { DIRECT_URL: migration.DIRECT_URL.replace("require", "disable") },
  { DIRECT_URL: migration.DIRECT_URL.replace(host, "untrusted.invalid") },
  { VERCEL_ENV: "preview" }, { VERCEL_ENV: "unknown" },
];

test("production runner accepts only the two reviewed commands, targets and SQL set", () => {
  checkMigrationFiles("prisma/migrations");
  assert.throws(() => checkMigrationFiles("prisma"));
  for (const command of [args, deploy]) {
    checkProductionOperation(command, migration);
    checkProductionOperation(command, { ...migration,
      DIRECT_URL: "postgresql://postgres:fixture@db." + productionProject + ".supabase.co:5432/postgres?sslmode=require" });
    for (const key of Object.keys(migration)) {
      assert.throws(() => checkProductionOperation(command, { ...migration, [key]: undefined }));
    }
    for (const patch of [...invalid, { SHADOW_DATABASE_URL: "unexpected" },
      { WARSHIP_PRODUCTION_MIGRATION: developmentProject }]) {
      assert.throws(() => checkProductionOperation(command, { ...migration, ...patch }));
    }
  }
  for (const command of [["db", "push"], ["generate"], ["migrate", "reset", ...args.slice(2)],
    ["migrate", "resolve", ...args.slice(2)], [...args, "--schema", "other"], [...deploy, "--url=other"]]) {
    assert.throws(() => checkProductionOperation(command, migration));
  }
});

test("Prisma resolves the protected config offline without a database engine", async t => {
  const previous = process.env;
  const argv = process.argv;
  t.after(() => { process.env = previous; process.argv = argv; });
  process.env = { ...migration, NODE_ENV: "test" };
  process.argv = [...argv.slice(0, 2), ...args];
  const result = await loadConfigFromFile({ configFile: args[3] });
  assert.ok(result.config);
  assert.match(result.config.schema!, /schema\.prisma$/);
  assert.match(result.config.migrations!.path!, /migrations$/);
});

test("mixed, missing or unknown avatar targets cannot reach the network", async t => {
  const env = process.env;
  const fetch = global.fetch;
  t.after(() => { process.env = env; global.fetch = fetch; });
  let network = 0;
  global.fetch = async () => { network++; throw Error("unexpected fetch"); };
  process.env = { ...production };
  assert.equal(checkAvatarTarget(), origin);
  assert.throws(() => developmentStorage());
  for (const patch of [...invalid, { AVATAR_STORAGE_SECRET_KEY: "invalid" },
    { NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "invalid" }]) {
    process.env = { ...production, ...patch };
    await assert.rejects(publisher());
  }
  for (const key of ["VERCEL_ENV", "NEXT_PUBLIC_SITE_URL", "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "DIRECT_URL", "DATABASE_URL", "AVATAR_STORAGE_SECRET_KEY"]) {
    process.env = { ...production };
    delete process.env[key];
    await assert.rejects(publisher());
  }
  assert.equal(network, 0);
});

test("mock production publication, replacement and retirement stay in one bucket", async t => {
  const env = process.env;
  const fetch = global.fetch;
  t.after(() => { process.env = env; global.fetch = fetch; });
  process.env = { ...production };
  const uploads: string[] = [];
  const deletes: string[] = [];
  global.fetch = async (input, init) => {
    const url = new URL(String(input));
    assert.equal(url.origin, origin);
    assert.equal(init?.redirect, "error");
    assert.equal(new Headers(init?.headers).has("cookie"), false);
    if (init?.method === "GET") {
      assert.equal(url.pathname, "/storage/v1/bucket/avatars");
      return Response.json({ public: true, file_size_limit: 524288, allowed_mime_types: ["image/webp"] });
    }
    if (init?.method === "POST") {
      assert(url.pathname.startsWith("/storage/v1/object/avatars/v1/"));
      uploads.push(url.pathname.slice("/storage/v1/object/avatars/".length));
      return Response.json({ Key: "ok" });
    }
    assert.equal(init?.method, "DELETE");
    assert.equal(url.pathname, "/storage/v1/object/avatars");
    deletes.push(...JSON.parse(String(init?.body)).prefixes);
    return Response.json([]);
  };
  const storage = await publisher();
  const prefix = origin + "/storage/v1/object/public/avatars/";
  assert.equal(storage.publicPrefix, prefix);
  const db = { userProfile: { updateMany: async () => ({ count: 1 }), findFirst: async () => null } } as unknown as PrismaClient;
  const save = (avatarUrl: string | null, bytes: Buffer | null) =>
    changeAvatar(db, storage, { id: "owner", updatedAt: new Date(), avatarUrl }, bytes, () => {});
  const first = await save(developmentPrefix + "v1/00000000-0000-4000-8000-000000000000.webp", Buffer.from("a"));
  assert.equal(first?.avatarUrl, prefix + uploads[0]);
  assert.deepEqual(deletes, []);
  assert.equal(managedKey(first!.avatarUrl, developmentPrefix), null);
  assert.equal(managedKey(first!.avatarUrl, prefix), uploads[0]);
  const second = await save(first!.avatarUrl, Buffer.from("b"));
  assert.equal(second?.avatarUrl, prefix + uploads[1]);
  assert.notEqual(uploads[0], uploads[1]);
  assert.deepEqual(deletes, [uploads[0]]);
  assert.equal((await save(second!.avatarUrl, null))?.avatarUrl, null);
  assert.deepEqual(deletes, uploads);
});
