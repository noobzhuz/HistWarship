import assert from "node:assert/strict";
import test from "node:test";
import type { Session, User } from "@supabase/supabase-js";
import { challenge, matchesOwner, open, passwordProof, seal, validPassword, verified, verifiedPurpose } from "../../lib/auth/flow";
import { authenticate, changePassword, isolatedAuth, passwordSignIn, publishSession, sendCode } from "../../lib/auth/service";
import { detailReturn } from "../../lib/detail-return";

const email = "member@example.invalid";
const user = { id: "existing-uuid", email, email_confirmed_at: "2023-01-01T00:00:00Z" } as User;
const pending = { ...user, email_confirmed_at: undefined, user_metadata: { email_verified: true, role: "ADMIN" } };
const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
const expires = Math.floor(Date.now() / 1000) + 3600;
const session = {
  user, access_token: [{ alg: "HS256" }, { sub: user.id, exp: expires }, "dummy"].map(encode).join("."),
  refresh_token: "dummy-refresh", expires_at: expires, expires_in: 3600, token_type: "bearer",
} as Session;

function fixture(t: import("node:test").TestContext) {
  const original = process.env;
  const originalFetch = global.fetch;
  t.after(() => { process.env = original; global.fetch = originalFetch; });
  process.env = {
    NODE_ENV: "test", NEXT_PUBLIC_SUPABASE_URL: "https://auth.invalid",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
    AUTH_FLOW_SECRET: "ae".repeat(32), NEXT_PUBLIC_SITE_URL: "https://example.invalid",
  };
  const state = {
    requests: [] as { path: string; body: Record<string, string | boolean> }[],
    active: true, consumed: false, sendStatus: 200, account: user, logouts: [] as string[],
  };
  global.fetch = async (input, init) => {
    const url = new URL(String(input));
    assert.equal(url.origin, "https://auth.invalid");
    assert.equal(init?.cache, "no-store");
    const body = JSON.parse(String(init?.body ?? "{}"));
    const path = init?.method + " " + url.pathname;
    state.requests.push({ path, body });
    const fail = () => Response.json({ code: "invalid_credentials", message: "private failure" }, { status: 400 });
    if (url.pathname.endsWith("/otp") || url.pathname.endsWith("/recover")) {
      return Response.json(state.sendStatus === 200 ? {} : { message: "private failure" }, { status: state.sendStatus });
    }
    if (path === "POST /auth/v1/token") return body.password === "valid-fixture" ? Response.json(session) : fail();
    if (path === "POST /auth/v1/verify") {
      if (state.consumed || body.token !== "012345") return fail();
      state.consumed = true;
      return Response.json(session);
    }
    if (path === "POST /auth/v1/logout") {
      state.logouts.push(url.searchParams.get("scope") ?? "");
      state.active = false;
      return Response.json({});
    }
    if (url.pathname === "/auth/v1/user" && state.active) return Response.json(state.account);
    return fail();
  };
  return state;
}

test("confirmation must come from the live, non-anonymous Auth user", () => {
  assert.equal(verified(pending), false);
  assert.equal(verified(null), false);
  assert.equal(verified({ ...user, is_anonymous: true }), false);
  assert.equal(verified({ ...user, email: undefined }), false);
  assert.equal(verified(user, "other@example.invalid"), false);
  assert.ok(verified(user, email.toUpperCase()));
});

test("no profile, session or password grant for unconfirmed or mismatched identities", async () => {
  const flow = challenge("register", email, null, "");
  for (const account of [pending, { ...user, id: "other" }]) {
    assert.throws(() => passwordProof(flow, account, session));
    assert.equal(await publishSession(account, session, assert.fail, () => assert.fail()), false);
  }
  assert.throws(() => passwordProof(challenge("login", email, null, ""), user, session));
  assert.throws(() => passwordProof(challenge("settings", email, "other", ""), user, session));
});

test("password and code authentication both reject unconfirmed identities", async t => {
  const state = fixture(t);
  state.account = pending;
  assert.equal(await authenticate(isolatedAuth(), email, "valid-fixture"), null);
  assert.deepEqual(state.logouts, ["local"]);
  state.active = true;
  assert.equal(await authenticate(isolatedAuth(), email, "012345", challenge("login", email, null, "")), null);
  assert.deepEqual(state.logouts, ["local", "local"]);
});

test("preserves the exact UUID and publishes only after provisioning succeeds", async t => {
  fixture(t);
  const result = await authenticate(isolatedAuth(), email, "valid-fixture");
  assert.ok(result);
  const calls: string[] = [];
  assert.equal(await publishSession(result.user, result.session, async id => calls.push(id), async () => {
    calls.push("published"); return true;
  }), true);
  assert.deepEqual(calls, [user.id, "published"]);
  await assert.rejects(publishSession(user, session, async () => { throw Error("profile unavailable"); }, () => assert.fail()), /profile unavailable/);
  assert.equal(await authenticate(isolatedAuth(), email, "incorrect"), null);
});

for (const purpose of ["login", "register", "recover", "settings"] as const) {
  test(purpose + " sends and verifies the intended native request, then rejects replay", async t => {
    const state = fixture(t);
    const flow = challenge(purpose, email, purpose === "settings" ? user.id : null, "");
    const recovery = purpose === "recover" || purpose === "settings";
    assert.ok(await sendCode(isolatedAuth(), flow));
    const sent = state.requests[0];
    assert.equal(sent.path, "POST /auth/v1/" + (recovery ? "recover" : "otp"));
    assert.equal(sent.body.email, email);
    assert.equal(sent.body.create_user, recovery ? undefined : purpose === "register");
    assert.equal(sent.body.password, undefined);
    assert.equal(await authenticate(isolatedAuth(), email, "999999", flow), null);
    const result = await authenticate(isolatedAuth(), email, "012345", flow);
    assert.equal(result?.user.id, user.id);
    assert.equal(state.requests[1].body.type, recovery ? "recovery" : "email");
    assert.equal(await authenticate(isolatedAuth(), email, "012345", flow), null);
    assert.equal(state.requests.some(req => req.path.startsWith("PUT")), false);
  });
}

test("a first confirmation through OTP login cannot silently activate a pre-registration password", () => {
  const flow = challenge("login", email, null, "");
  assert.equal(verifiedPurpose(flow, user, true).purpose, "login");
  const first = { ...user, email_confirmed_at: new Date(flow.sent + 1000).toISOString() };
  assert.equal(verifiedPurpose(flow, first, true).purpose, "register");
  assert.equal(verifiedPurpose(flow, pending, true).purpose, "register");
});

test("a pre-created password cannot bootstrap a profile even after the email was confirmed", async t => {
  const state = fixture(t);
  assert.equal(await passwordSignIn(isolatedAuth(), email, "valid-fixture", async () => false), null);
  assert.deepEqual(state.logouts, ["local"]);
  assert.equal(verifiedPurpose(challenge("login", email, null, ""), user, false).purpose, "register");
  state.active = true;
  assert.equal((await passwordSignIn(isolatedAuth(), email, "valid-fixture", async id => id === user.id))?.user.id, user.id);
});

test("unknown address, recipient limit and successful sends have the same outward result", async t => {
  const state = fixture(t);
  for (const status of [200, 400, 422, 429]) {
    state.sendStatus = status;
    for (const mode of ["recover", "login", "register"] as const) {
      assert.equal(await sendCode(isolatedAuth(), challenge(mode, email, null, "")), true);
    }
  }
});

test("flow cookie is confidential, tamper resistant, short-lived and bound to site and project", t => {
  fixture(t);
  const code = challenge("recover", email, null, "/ships/uss-iowa");
  const grant = passwordProof(code, user, session);
  const value = seal(grant);
  assert.notEqual(grant.id, code.id);
  assert.notEqual(value, seal(grant));
  for (const secret of [email, session.access_token, session.refresh_token]) {
    assert.ok(!Buffer.from(value, "base64url").includes(secret));
  }
  assert.deepEqual(open(value), grant);
  assert.equal(open(value, grant.expires), null);
  assert.equal(open(seal(code), code.sent + 600_000), null);
  assert.equal(open((value[0] === "A" ? "B" : "A") + value.slice(1)), null);
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://elsewhere.invalid";
  assert.equal(open(value), null);
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://auth.invalid";
  process.env.NEXT_PUBLIC_SITE_URL = "https://other.invalid";
  assert.equal(open(value), null);
  delete process.env.AUTH_FLOW_SECRET;
  assert.throws(() => seal(grant));
});

test("password grant is bound to the original browser account and checked with Auth on use", async t => {
  const state = fixture(t);
  const proof = passwordProof(challenge("settings", email, user.id, ""), user, session);
  assert.ok(matchesOwner(proof, user.id));
  assert.ok(!matchesOwner(proof, null));
  assert.ok(!matchesOwner(proof, "changed-user"));
  assert.ok(!matchesOwner(challenge("recover", email, null, ""), user.id));
  state.account = { ...user, id: "another-user" };
  assert.equal(await changePassword(isolatedAuth(), proof, "strong-test-password"), null);
  assert.equal(await changePassword(isolatedAuth(), { ...proof, expires: 0 }, "strong-test-password"), null);
  assert.ok(!state.requests.some(req => req.path.startsWith("PUT")));
});

for (const purpose of ["recover", "register", "settings"] as const) {
  test(purpose + " updates only the current Auth identity and consumes the temporary grant", async t => {
    const state = fixture(t);
    const proof = passwordProof(challenge(purpose, email, purpose === "settings" ? user.id : null, ""), user, session);
    assert.equal(await changePassword(isolatedAuth(), proof, "new-test-password"), "changed");
    assert.equal(await changePassword(isolatedAuth(), proof, "another-password"), null);
    const writes = state.requests.filter(req => req.path.startsWith("PUT"));
    assert.equal(writes.length, 1);
    assert.deepEqual(writes[0].body, { password: "new-test-password", code_challenge: null, code_challenge_method: null });
    assert.deepEqual(state.logouts, [purpose === "settings" ? "local" : "global"]);
  });
}

test("password length and closed return destinations", () => {
  assert.ok(validPassword("A test password"));
  assert.ok(!validPassword("too short"));
  assert.ok(!validPassword("a".repeat(73)));
  assert.ok(!validPassword("\u4e00".repeat(25)));
  assert.ok(!validPassword("long-enough\u0000password"));
  assert.equal(detailReturn("/ships/uss-iowa"), "/ships/uss-iowa");
  for (const path of ["//evil.invalid", "https://evil.invalid", "/auth/callback", "/ships/../admin", "/settings/account"]) {
    assert.equal(detailReturn(path), "");
  }
});
