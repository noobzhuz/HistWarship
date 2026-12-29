import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { GET } from "../../app/auth/callback/route";

test("mixed legacy flows reject before exchange and use the configured origin", async t => {
  const env = process.env;
  t.after(() => { process.env = env; });
  process.env = {
    NODE_ENV: "test", NEXT_PUBLIC_SITE_URL: "https://site.invalid",
    NEXT_PUBLIC_SUPABASE_URL: "https://auth.invalid", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
  };
  const result = await GET(new NextRequest("https://other.invalid/auth/callback?code=fixture&type=email&token_hash=fixture&next=//other.invalid"));
  assert.equal(result.headers.get("location"), "https://site.invalid/auth/login?error=invalid-link");
  assert.equal(result.headers.get("referrer-policy"), "no-referrer");
  assert.match(result.headers.get("cache-control") ?? "", /private.*no-store/);
  assert.equal(result.headers.has("set-cookie"), false);
});
