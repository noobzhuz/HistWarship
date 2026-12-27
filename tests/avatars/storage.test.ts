import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { developmentOrigin, publisher } from "../../lib/avatars/storage";

test("publisher pins the project, validates the bucket and never upserts or follows client paths", async t => {
  const requests: { url: string; method: string; headers: Headers; body: unknown }[] = [];
  const env = process.env;
  const previousFetch = global.fetch;
  t.after(() => { global.fetch = previousFetch; process.env = env; });
  process.env = {
    NODE_ENV: "test",
    NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
    NEXT_PUBLIC_SUPABASE_URL: developmentOrigin,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
    DATABASE_URL: "postgresql://postgres.djxhoinbjqwrksgguvnz:fixture@aws-0-us-west-2.pooler.supabase.com:6543/postgres?pgbouncer=true&sslmode=require",
    DIRECT_URL: "postgresql://postgres.djxhoinbjqwrksgguvnz:fixture@aws-0-us-west-2.pooler.supabase.com:5432/postgres?sslmode=require",
  };
  let valid = false;
  global.fetch = async (input, init) => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    assert.equal(init?.redirect, "error");
    assert.equal(init?.cache, "no-store");
    assert.equal(headers.get("apikey"), "sb_secret_fixture");
    assert(!headers.has("Cookie"));
    const method = init?.method || "GET";
    requests.push({ url, method, headers, body: init?.body });
    if (method === "GET") return Response.json({
      public: valid, allowed_mime_types: ["image/webp"], file_size_limit: 524288,
    });
    return Response.json(method === "POST" ? { Key: "created" } : []);
  };
  await assert.rejects(publisher());
  process.env.AVATAR_STORAGE_SECRET_KEY = "sb_secret_fixture";
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.invalid";
  await assert.rejects(publisher());
  assert.equal(requests.length, 0);
  process.env.NEXT_PUBLIC_SUPABASE_URL = developmentOrigin;
  await assert.rejects(publisher());
  valid = true;
  const storage = await publisher();
  await assert.rejects(storage.remove("../foreign.webp"));
  const key = "v1/" + randomUUID() + ".webp";
  const bytes = Buffer.from("already processed fixture");
  await storage.upload(key, bytes);
  await storage.remove(key);
  assert.deepEqual(requests.map(req => req.method), ["GET", "GET", "POST", "DELETE"]);
  const upload = requests[2];
  assert.equal(upload.url, developmentOrigin + "/storage/v1/object/avatars/" + key);
  assert.equal(upload.headers.get("content-type"), "image/webp");
  assert.equal(upload.headers.get("x-upsert"), "false");
  assert.deepEqual(upload.body, bytes);
  assert.deepEqual(JSON.parse(String(requests[3].body)), { prefixes: [key] });

  const preview = "https://warship-explorer-git-v2-warship-explorer.vercel.app";
  process.env.VERCEL_ENV = "preview";
  process.env.NEXT_PUBLIC_SITE_URL = preview;
  const previewStorage = await publisher();
  await previewStorage.upload(key, bytes);
  assert.equal(requests[5].url, upload.url);
  for (const site of [preview + "/", preview + ".example.org", "https://other.vercel.app",
    "http://localhost:3001", preview.replace("https:", "http:"), ""]) {
    process.env.NEXT_PUBLIC_SITE_URL = site;
    await assert.rejects(publisher());
  }
  process.env.NEXT_PUBLIC_SITE_URL = preview;
  process.env.VERCEL_ENV = "production";
  await assert.rejects(publisher());
  process.env.VERCEL_ENV = "preview";
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://other.supabase.co";
  await assert.rejects(publisher());
  process.env.NEXT_PUBLIC_SUPABASE_URL = developmentOrigin;
  process.env.DATABASE_URL = "postgresql://postgres.other:fixture@invalid";
  await assert.rejects(publisher());
  assert.equal(requests.length, 6);
});
