import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test, { type TestContext } from "node:test";
import { checkAvatarTarget, developmentStorage, publisher } from "../../lib/avatars/storage";
import { databaseTarget, developmentProject, productionProject, productionSite } from "../../lib/supabase/targets";

const host = "aws-1-us-east-1.pooler.supabase.com";
const secret = "never-log-this%40fixture";
const base = "postgresql://postgres." + productionProject + ":" + secret + "@" + host;
const runtime = base + ":6543/postgres?pgbouncer=true&sslmode=require";
const direct = base + ":5432/postgres?sslmode=require";
const origin = "https://" + productionProject + ".supabase.co";
const valid: NodeJS.ProcessEnv = {
  NODE_ENV: "test", VERCEL_ENV: "production", NEXT_PUBLIC_SITE_URL: productionSite,
  NEXT_PUBLIC_SUPABASE_URL: origin, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
  AVATAR_STORAGE_SECRET_KEY: "sb_secret_fixture", DATABASE_URL: runtime, DIRECT_URL: direct,
};

function fixture(t: TestContext) {
  const env = process.env;
  const fetch = global.fetch;
  t.after(() => { process.env = env; global.fetch = fetch; });
  process.env = { ...valid };
  const log: unknown[][] = [];
  t.mock.method(console, "error", (...args: unknown[]) => { log.push(args); });
  let calls = 0;
  global.fetch = async () => { calls++; throw new Error(secret); };
  return {
    log,
    expect(code: string) {
      assert.deepEqual(log.splice(0), [["[avatar-storage]", code]]);
      assert.equal(calls, 0);
    },
  };
}

test("avatar deployment checks log only fixed codes before any network call", async t => {
  const f = fixture(t);
  const cases: [string, string | undefined, string][] = [
    ["VERCEL_ENV", undefined, "VERCEL_ENV_MISSING"],
    ["VERCEL_ENV", "production\n", "VERCEL_ENV_WHITESPACE"],
    ["VERCEL_ENV", "unknown", "VERCEL_ENV_UNSUPPORTED"],
    ["NEXT_PUBLIC_SITE_URL", "", "SITE_MISSING"],
    ["NEXT_PUBLIC_SITE_URL", productionSite + " ", "SITE_WHITESPACE"],
    ["NEXT_PUBLIC_SITE_URL", productionSite + "/", "SITE_MISMATCH"],
    ["AVATAR_STORAGE_SECRET_KEY", "", "SECRET_MISSING"],
    ["AVATAR_STORAGE_SECRET_KEY", "sb_secret_fixture\r\n", "SECRET_WHITESPACE"],
    ["AVATAR_STORAGE_SECRET_KEY", secret, "SECRET_FORMAT"],
    ["NEXT_PUBLIC_SUPABASE_URL", "", "SUPABASE_URL_MISSING"],
    ["NEXT_PUBLIC_SUPABASE_URL", origin + "\t", "SUPABASE_URL_WHITESPACE"],
    ["NEXT_PUBLIC_SUPABASE_URL", origin.replace(productionProject, developmentProject), "SUPABASE_URL_MISMATCH"],
    ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", undefined, "PUBLISHABLE_MISSING"],
    ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_a b", "PUBLISHABLE_WHITESPACE"],
    ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", secret, "PUBLISHABLE_FORMAT"],
  ];
  for (const [key, value, code] of cases) {
    process.env = { ...valid, [key]: value };
    await assert.rejects(publisher(), { message: "Avatar storage configuration unavailable" });
    f.expect(code);
  }
  process.env = { ...valid };
  assert.throws(developmentStorage);
  f.expect("DEVELOPMENT_ONLY");
  Object.defineProperty(globalThis, "window", { value: {}, configurable: true });
  try {
    assert.throws(checkAvatarTarget, { message: "Avatar storage configuration unavailable" });
    assert.deepEqual(f.log, []);
  } finally {
    Reflect.deleteProperty(globalThis, "window");
  }
});

test("both database URL checks agree with the migration guard and never log input", t => {
  const f = fixture(t);
  for (const key of ["DATABASE_URL", "DIRECT_URL"] as const) {
    const session = key === "DIRECT_URL";
    const url = session ? direct : runtime;
    const port = session ? "5432" : "6543";
    const cases: [string, string][] = [
      ["MISSING", ""], ["WHITESPACE", url + "\n"], ["PARSE", secret],
      ["PROTOCOL", url.replace("postgresql:", "postgres:")],
      ["HOST", url.replace(host, host + ".invalid")],
      ["USERNAME", url.replace(productionProject, developmentProject)],
      ["PASSWORD_MISSING", url.replace(secret, "")],
      ["PASSWORD_ENCODING", url.replace(secret, "unescaped!")],
      ["PASSWORD_UTF8", url.replace(secret, "%FF")],
      ["PORT", url.replace(port, "5433")],
      ["DATABASE", url.replace("/postgres?", "/other?")],
      ["FRAGMENT", url + "#" + secret],
      ["NON_CANONICAL", url.replace(":" + port, ":0" + port)],
      ["DUPLICATE_PARAMETER", url + "&sslmode=require"],
      ["SSL_MISSING", url.replace(/[?&]sslmode=require$/, "")],
      ["SSL_MODE", url.replace("require", "disable")],
      ["UNSUPPORTED_PARAMETER", url + "&" + secret + "=1"],
    ];
    if (session) cases.push(
      ["UNSUPPORTED_PARAMETER", url + "&pgbouncer=true"],
      ["NON_CANONICAL", url.replace("sslmode=require", "")],
    );
    else cases.push(
      ["PGBOUNCER_MISSING", url.replace("pgbouncer=true&", "")],
      ["PGBOUNCER_MODE", url.replace("true", "false")],
      ["CONNECTION_LIMIT", url + "&connection_limit=0"],
      ["POOL_TIMEOUT", url + "&pool_timeout=abc"],
    );
    for (const [code, value] of cases) {
      process.env = { ...valid, [key]: value };
      assert.equal(databaseTarget(value, productionProject, session), false);
      assert.throws(checkAvatarTarget, { message: "Avatar storage configuration unavailable" });
      f.expect(key + "_" + code);
    }
  }
  process.env = { ...valid, DATABASE_URL: runtime + "&connection_limit=1&pool_timeout=20",
    DIRECT_URL: "postgresql://postgres:" + secret + "@db." + productionProject + ".supabase.co:5432/postgres?sslmode=require" };
  assert.equal(checkAvatarTarget(), origin);
  assert.deepEqual(f.log, []);
});

test("bucket and object failures discard provider messages, URLs and object names", async t => {
  const f = fixture(t);
  const bucket = { public: true, allowed_mime_types: ["image/webp"], file_size_limit: 524288 };
  const cases: [string, number, unknown][] = [
    ["BUCKET_DENIED", 401, { message: secret }],
    ["BUCKET_DENIED", 403, { message: secret }],
    ["BUCKET_MISSING", 404, { message: secret }],
    ["BUCKET_REQUEST", 500, { message: secret }],
    ["BUCKET_MISSING", 200, null],
    ["BUCKET_PRIVATE", 200, { ...bucket, public: false }],
    ["BUCKET_SIZE", 200, { ...bucket, file_size_limit: 1 }],
    ["BUCKET_MIME_COUNT", 200, { ...bucket, allowed_mime_types: ["image/webp", secret] }],
    ["BUCKET_MIME_TYPE", 200, { ...bucket, allowed_mime_types: [secret] }],
  ];
  for (const [code, status, body] of cases) {
    global.fetch = async () => Response.json(body, { status });
    await assert.rejects(publisher(), { message: "Check avatar bucket configuration" });
    f.expect(code);
  }
  global.fetch = async () => Response.json(bucket);
  const storage = await publisher();
  const key = "v1/00000000-0000-4000-8000-000000000001.webp";
  global.fetch = async () => Response.json({ message: secret }, { status: 403 });
  await assert.rejects(storage.upload(secret, Buffer.alloc(1)));
  f.expect("UPLOAD_KEY");
  await assert.rejects(storage.remove(secret));
  f.expect("REMOVE_KEY");
  await assert.rejects(storage.upload(key, Buffer.alloc(1)));
  f.expect("UPLOAD_FAILED");
  await assert.rejects(storage.remove(key));
  f.expect("REMOVE_FAILED");

  const sdk = createRequire(__filename)("@supabase/supabase-js");
  t.mock.method(sdk, "createClient", () => { throw new Error(secret); });
  await assert.rejects(publisher(), { message: "Avatar storage configuration unavailable" });
  f.expect("CLIENT_INIT");
});
