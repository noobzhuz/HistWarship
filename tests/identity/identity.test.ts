import assert from "node:assert/strict";
import test from "node:test";
import { publicName, publicAvatar, validateBio, validateDisplayName, validateUsername } from "../../lib/identity";

test("validate original ASCII before canonicalizing", () => {
  assert.deepEqual(validateUsername("  A_1 "), { value: "a_1" });
  assert.deepEqual(validateUsername("A".repeat(24)), { value: "a".repeat(24) });
  for (const value of ["", "ab", "a".repeat(25), "foo.bar", "fo o", "Kelvin", "a@b", "étoile",
    "Admin", "ADMINISTRATOR", "Official", "SYSTEM", "support", "moderator", "root"]) {
    assert("error" in validateUsername(value), value);
  }
});

test("Unicode code points, optional bio and private fallback", () => {
  assert("value" in validateDisplayName("⚓".repeat(50)));
  assert("value" in validateDisplayName("🚢".repeat(50)));
  assert("error" in validateDisplayName("🚢".repeat(51)));
  assert("error" in validateDisplayName("  "));
  assert("value" in validateBio("船".repeat(300)));
  assert("error" in validateBio("船".repeat(301)));
  assert.deepEqual(validateBio(" "), { value: null });
  const email = "synthetic@example.invalid";
  assert("error" in validateDisplayName(email));
  assert("error" in validateBio("Contact " + email));
  assert.equal(publicName(email), "Community contributor");
  assert.equal(publicName(null), "Community contributor");
  assert.equal(publicName("A".repeat(60)), "A".repeat(60));
  assert.equal(publicAvatar("https://example.invalid/synthetic%40example.invalid"), null);
});
