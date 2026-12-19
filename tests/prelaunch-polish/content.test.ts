import assert from "node:assert/strict";
import test from "node:test";

import {
  HIDDEN_DEMO_COMMUNITY_AUTHOR_IDS,
  HIDDEN_DEMO_COMMUNITY_POST_SLUGS,
  publicCommunityPostVisibility,
} from "../../lib/community-visibility";
import { cleanPublicSourceNotes } from "../../lib/public-content";

test("community visibility excludes the exact seed account and stable demo slugs while allowing null user slugs", () => {
  assert.deepEqual(HIDDEN_DEMO_COMMUNITY_AUTHOR_IDS, ["00000000-0000-4000-8000-000000000001"]);
  assert.deepEqual(HIDDEN_DEMO_COMMUNITY_POST_SLUGS, [
    "demo-uss-salem-first-visit-discussion",
    "demo-battleship-cove-family-visit",
    "demo-hms-belfast-short-trip-report",
  ]);
  const visibilityClauses = publicCommunityPostVisibility.AND ?? [];
  assert.equal(Array.isArray(visibilityClauses), true);
  if (!Array.isArray(visibilityClauses)) throw new Error("Expected visibility clauses to be an array.");
  assert.deepEqual(visibilityClauses[0], {
    authorId: { notIn: [...HIDDEN_DEMO_COMMUNITY_AUTHOR_IDS] },
  });
  assert.deepEqual(visibilityClauses[1], {
    OR: [
      { slug: null },
      { slug: { notIn: [...HIDDEN_DEMO_COMMUNITY_POST_SLUGS] } },
    ],
  });
});

test("public source notes remove internal tier copy without hiding useful provenance", () => {
  assert.equal(
    cleanPublicSourceNotes("Official identity reviewed. Original Warship Explorer Basic summary."),
    "Official identity reviewed.",
  );
  assert.equal(cleanPublicSourceNotes("Original Warship Explorer Basic summary."), null);
  assert.equal(cleanPublicSourceNotes("Visitor guidance checked with the museum."), "Visitor guidance checked with the museum.");
});
