import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { updateSession } from "../../lib/supabase/middleware";
import { protectResponse } from "../../lib/supabase/cache";
import { GET } from "../../app/auth/callback/route";

function check(headers: Headers) {
  assert.match(headers.get("cache-control") ?? "", /private.*no-store/);
  assert.equal(headers.get("expires"), "0");
  assert.equal(headers.get("pragma"), "no-cache");
}

test("middleware protects logout, private routes and requests with session fragments", async t => {
  const env = process.env;
  t.after(() => { process.env = env; });
  process.env = { NODE_ENV: "test" };
  const request = (path: string, init?: ConstructorParameters<typeof NextRequest>[1]) =>
    new NextRequest("https://example.invalid" + path, init);
  for (const path of ["/auth/callback", "/settings/account", "/u/test", "/account/complete", "/api/account/collection"]) {
    check((await updateSession(request(path))).headers);
  }
  check((await updateSession(request("/", { method: "POST" }))).headers);
  check((await updateSession(request("/map", { headers: { cookie: "sb-fixture-auth-token.0=example" } }))).headers);
  assert.equal((await updateSession(request("/map"))).headers.get("cache-control"), null);
  const redirect = await GET(request("/auth/callback"));
  assert.equal(redirect.status, 307);
  check(redirect.headers);
});

test("mock session refresh forwards the replacement cookie and cache policy together", async t => {
  const env = process.env;
  const fetch = global.fetch;
  t.after(() => { process.env = env; global.fetch = fetch; });
  process.env = {
    NODE_ENV: "test", NEXT_PUBLIC_SITE_URL: "https://example.invalid", NEXT_PUBLIC_SUPABASE_URL: "https://fixture.invalid",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
  };
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const access = [{ alg: "HS256" }, { exp: Math.floor(Date.now() / 1000) + 3600, sub: "owner" }, "dummy"]
    .map(encode).join(".");
  const user = { id: "owner" };
  global.fetch = async input => String(input).includes("/token")
    ? Response.json({ access_token: access, refresh_token: "new", expires_in: 3600, user })
    : Response.json(user);
  const expired = "base64-" + encode({ access_token: "fixture", refresh_token: "fixture", expires_at: 1 });
  const name = "sb-fixture-auth-token";
  const result = await updateSession(new NextRequest("https://example.invalid/", {
    headers: { cookie: name + "=" + expired },
  }));
  const cookie = result.cookies.get(name);
  assert.equal(cookie?.secure, true);
  assert.equal(cookie?.httpOnly, true);
  assert.equal(cookie?.sameSite, "lax");
  const replacement = cookie?.value;
  assert(replacement && replacement !== expired);
  check(result.headers);
});

test("preserve SSR cache headers on cookie writes", () => {
  const headers = new Headers({ "Cache-Control": "public" });
  const supplied = { "Cache-Control": "private, no-store, max-age=0", Expires: "0", Pragma: "no-cache" };
  protectResponse(headers, supplied);
  check(headers);
  assert.equal(headers.get("cache-control"), supplied["Cache-Control"]);
});
