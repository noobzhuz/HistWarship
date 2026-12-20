import assert from "node:assert/strict";
import test from "node:test";
import { ContentStatus, PostType, type PrismaClient } from "@prisma/client";

import {
  FILTERED_COMMUNITY_PAGE_SIZE,
  buildCreateDiscussionHref,
  loadCommunityPagePosts,
  parseCommunityFilters,
  loadRelatedCommunityPreview,
  loadRelatedCommunityPreviewBySlug,
  MAX_COMMUNITY_CURSOR_LENGTH,
  MAX_COMMUNITY_ENTITY_SLUG_LENGTH,
  parseCommunityCursor,
  parseCommunityEntityFilter,
  RELATED_COMMUNITY_PREVIEW_LIMIT,
  resolveCommunityEntityTarget,
  resolveDiscussionCreationContext,
  type CommunityEntityTarget,
} from "../../lib/community-data";
import { communityHref } from "../../lib/community-feed";
import { validateDiscussionFormData } from "../../lib/community-post-validation";
import { publicCommunityPostVisibility } from "../../lib/community-visibility";

const createdAt = new Date("2026-11-01T12:00:00.000Z");

const relatedRow = (index: number, type: PostType = PostType.DISCUSSION) => ({
  id: `post-${String(index).padStart(2, "0")}`,
  title: `Post ${index}`,
  body: `Body for post ${index}`,
  type,
  createdAt: new Date(createdAt.getTime() - index * 1_000),
  author: { displayName: index === 0 ? "Test author" : null },
});

const communityRow = (type: PostType) => ({
  ...relatedRow(type === PostType.DISCUSSION ? 0 : 1, type),
  ship: {
    slug: "uss-test",
    name: "USS Test",
    site: { slug: "test-harbor", name: "Test Harbor" },
  },
  site: null,
  _count: { comments: 2 },
});

const shipTarget: CommunityEntityTarget = {
  kind: "ship",
  id: "ship-id",
  slug: "uss-test",
  name: "USS Test",
  href: "/ships/uss-test",
};

const siteTarget: CommunityEntityTarget = {
  kind: "site",
  id: "site-id",
  slug: "test-harbor",
  name: "Test Harbor",
  href: "/sites/test-harbor",
};

test("entity filter parsing accepts one canonical slug and rejects unsafe shapes", () => {
  assert.deepEqual(parseCommunityEntityFilter({}), { kind: "none" });
  assert.deepEqual(parseCommunityEntityFilter({ ship: "uss-test" }), {
    kind: "valid",
    filter: { kind: "ship", slug: "uss-test" },
  });
  assert.deepEqual(parseCommunityEntityFilter({ site: "test-harbor" }), {
    kind: "valid",
    filter: { kind: "site", slug: "test-harbor" },
  });

  for (const input of [
    { ship: "uss-test", site: "test-harbor" },
    { ship: ["uss-test", "uss-other"] },
    { site: ["test-harbor"] },
    { ship: "" },
    { ship: "USS Test" },
    { site: "../test-harbor" },
    { ship: "a".repeat(MAX_COMMUNITY_ENTITY_SLUG_LENGTH + 1) },
  ]) {
    assert.deepEqual(parseCommunityEntityFilter(input), { kind: "invalid" });
  }
});

test("entity resolution verifies a ship slug through the database and returns its canonical link", async () => {
  let shipQuery: unknown;
  const client = {
    ship: {
      findUnique: async (args: unknown) => {
        shipQuery = args;
        return { id: "ship-id", slug: "uss-test", name: "USS Test" };
      },
    },
    museumSite: { findUnique: async () => null },
  } as unknown as Pick<PrismaClient, "ship" | "museumSite">;

  const target = await resolveCommunityEntityTarget(client, { kind: "ship", slug: "uss-test" });

  assert.deepEqual(shipQuery, {
    where: { slug: "uss-test" },
    select: { id: true, slug: true, name: true },
  });
  assert.deepEqual(target, shipTarget);
});

test("entity resolution returns null for an unknown or stale museum site", async () => {
  const client = {
    ship: { findUnique: async () => null },
    museumSite: { findUnique: async () => null },
  } as unknown as Pick<PrismaClient, "ship" | "museumSite">;

  assert.equal(
    await resolveCommunityEntityTarget(client, { kind: "site", slug: "missing-site" }),
    null,
  );
});

test("discussion creation context maps verified ship and site slugs to existing target IDs", async () => {
  const client = {
    ship: {
      findUnique: async () => ({ id: "verified-ship-id", slug: "uss-test", name: "USS Test" }),
    },
    museumSite: {
      findUnique: async () => ({ id: "verified-site-id", slug: "test-harbor", name: "Test Harbor" }),
    },
  } as unknown as Pick<PrismaClient, "ship" | "museumSite">;

  assert.deepEqual(await resolveDiscussionCreationContext(client, { ship: "uss-test" }), {
    initialTarget: "ship:verified-ship-id",
    warning: null,
  });
  assert.deepEqual(await resolveDiscussionCreationContext(client, { site: "test-harbor" }), {
    initialTarget: "site:verified-site-id",
    warning: null,
  });
  assert.equal(buildCreateDiscussionHref(shipTarget), "/community/posts/new?ship=uss-test");
  assert.equal(buildCreateDiscussionHref(siteTarget), "/community/posts/new?site=test-harbor");
});

test("general discussion creation stays unselected without querying an entity", async () => {
  let queryCount = 0;
  const client = {
    ship: { findUnique: async () => { queryCount += 1; return null; } },
    museumSite: { findUnique: async () => { queryCount += 1; return null; } },
  } as unknown as Pick<PrismaClient, "ship" | "museumSite">;

  assert.deepEqual(await resolveDiscussionCreationContext(client, {}), {
    initialTarget: "",
    warning: null,
  });
  assert.equal(queryCount, 0);
});

test("invalid, repeated, conflicting, malformed, and oversized creation hints warn and remain unselected", async () => {
  let queryCount = 0;
  const client = {
    ship: { findUnique: async () => { queryCount += 1; return null; } },
    museumSite: { findUnique: async () => { queryCount += 1; return null; } },
  } as unknown as Pick<PrismaClient, "ship" | "museumSite">;
  const invalidHints = [
    { ship: ["uss-test", "uss-other"] },
    { site: ["test-harbor"] },
    { ship: "uss-test", site: "test-harbor" },
    { ship: "USS Test" },
    { site: "../test-harbor" },
    { ship: "a".repeat(MAX_COMMUNITY_ENTITY_SLUG_LENGTH + 1) },
  ];

  for (const hint of invalidHints) {
    const context = await resolveDiscussionCreationContext(client, hint);

    assert.equal(context.initialTarget, "");
    assert.match(context.warning ?? "", /could not use/i);
  }
  assert.equal(queryCount, 0);
});

test("unknown or stale creation targets warn without selecting a client-supplied value", async () => {
  const client = {
    ship: { findUnique: async () => null },
    museumSite: { findUnique: async () => null },
  } as unknown as Pick<PrismaClient, "ship" | "museumSite">;

  const context = await resolveDiscussionCreationContext(client, { ship: "missing-ship" });

  assert.equal(context.initialTarget, "");
  assert.match(context.warning ?? "", /no longer available/i);
});

test("discussion form validation accepts one structured target and rejects forged or repeated associations", () => {
  const valid = new FormData();
  valid.set("title", "A valid discussion title");
  valid.set("body", "A sufficiently long discussion body for validation.");
  valid.set("target", "ship:verified-ship-id");

  assert.deepEqual(validateDiscussionFormData(valid), {
    success: true,
    data: {
      title: "A valid discussion title",
      body: "A sufficiently long discussion body for validation.",
      target: { kind: "ship", id: "verified-ship-id" },
    },
  });

  const forged = new FormData();
  forged.set("title", "A valid discussion title");
  forged.set("body", "A sufficiently long discussion body for validation.");
  forged.set("target", "ship:verified-ship-id&site:forged-site-id");
  const forgedResult = validateDiscussionFormData(forged);

  assert.equal(forgedResult.success, false);
  if (!forgedResult.success) assert.match(forgedResult.fieldErrors.target ?? "", /valid ship/i);

  const repeated = new FormData();
  repeated.set("title", "A valid discussion title");
  repeated.set("body", "A sufficiently long discussion body for validation.");
  repeated.append("target", "ship:verified-ship-id");
  repeated.append("target", "site:forged-site-id");
  const repeatedResult = validateDiscussionFormData(repeated);

  assert.equal(repeatedResult.success, false);
  if (!repeatedResult.success) assert.match(repeatedResult.fieldErrors.target ?? "", /valid ship/i);
});

test("ship preview query enforces exact ownership, public visibility, approved types, order, and limit", async () => {
  let query: Record<string, unknown> | undefined;
  const client = {
    post: {
      findMany: async (args: Record<string, unknown>) => {
        query = args;
        return [relatedRow(0), relatedRow(1, PostType.TRIP_REPORT)];
      },
    },
  } as unknown as Pick<PrismaClient, "post">;

  const posts = await loadRelatedCommunityPreview(client, shipTarget);

  assert.deepEqual(query?.where, {
    status: ContentStatus.PUBLISHED,
    type: { in: [PostType.DISCUSSION, PostType.TRIP_REPORT] },
    ...publicCommunityPostVisibility,
    shipId: "ship-id",
    siteId: null,
  });
  assert.deepEqual(query?.orderBy, [{ createdAt: "desc" }, { id: "desc" }]);
  assert.equal(query?.take, RELATED_COMMUNITY_PREVIEW_LIMIT);
  assert.deepEqual(Object.keys(query?.select as object).sort(), [
    "author",
    "body",
    "createdAt",
    "id",
    "title",
    "type",
  ]);
  assert.deepEqual(posts.map((post) => post.type), [PostType.DISCUSSION, PostType.TRIP_REPORT]);
  assert.equal(posts[0]?.postHref, "/community/posts/post-00");
  assert.equal(posts[0]?.authorName, "Test author");
  assert.equal(posts[1]?.authorName, "Community contributor");
});

test("site preview query excludes ship, general, unrelated, dual-target, unpublished, and Article records", async () => {
  let query: Record<string, unknown> | undefined;
  const client = {
    post: {
      findMany: async (args: Record<string, unknown>) => {
        query = args;
        return [];
      },
    },
  } as unknown as Pick<PrismaClient, "post">;

  await loadRelatedCommunityPreview(client, siteTarget);

  assert.deepEqual(query?.where, {
    status: ContentStatus.PUBLISHED,
    type: { in: [PostType.DISCUSSION, PostType.TRIP_REPORT] },
    ...publicCommunityPostVisibility,
    siteId: "site-id",
    shipId: null,
  });
  const where = query?.where as { status: ContentStatus; type: { in: PostType[] } };
  assert.equal(where.status, ContentStatus.PUBLISHED);
  assert.equal(where.type.in.includes(PostType.ARTICLE), false);
  assert.equal(where.type.in.includes(PostType.DISCUSSION), true);
  assert.equal(where.type.in.includes(PostType.TRIP_REPORT), true);
});

test("detail preview can use a canonical slug for parallel entity and Community reads", async () => {
  let query: Record<string, unknown> | undefined;
  const client = {
    post: {
      findMany: async (args: Record<string, unknown>) => {
        query = args;
        return [];
      },
    },
  } as unknown as Pick<PrismaClient, "post">;

  await loadRelatedCommunityPreviewBySlug(client, { kind: "ship", slug: "uss-test" });

  assert.deepEqual(query?.where, {
    status: ContentStatus.PUBLISHED,
    type: { in: [PostType.DISCUSSION, PostType.TRIP_REPORT] },
    ...publicCommunityPostVisibility,
    ship: { is: { slug: "uss-test" } },
    siteId: null,
  });
  assert.equal(query?.take, RELATED_COMMUNITY_PREVIEW_LIMIT);
});

test("filtered listing returns 20 posts and a cursor from the last visible row", async () => {
  const rows = Array.from(
    { length: FILTERED_COMMUNITY_PAGE_SIZE + 1 },
    (_, index) => ({
      ...communityRow(PostType.DISCUSSION),
      ...relatedRow(index, index % 2 ? PostType.TRIP_REPORT : PostType.DISCUSSION),
    }),
  );
  let query: Record<string, unknown> | undefined;
  const client = {
    post: {
      findMany: async (args: Record<string, unknown>) => {
        query = args;
        return rows;
      },
    },
  } as unknown as Pick<PrismaClient, "post">;

  const page = await loadCommunityPagePosts(client, { ship: shipTarget.slug }, null);

  assert.equal(query?.take, FILTERED_COMMUNITY_PAGE_SIZE + 1);
  assert.deepEqual(query?.orderBy, [{ createdAt: "desc" }, { id: "desc" }]);
  assert.equal(page.items.length, FILTERED_COMMUNITY_PAGE_SIZE);
  assert.equal(page.items.some((post) => post.id === rows.at(-1)?.id), false);
  assert.deepEqual(parseCommunityCursor(page.nextCursor ?? undefined), {
    createdAt: rows[FILTERED_COMMUNITY_PAGE_SIZE - 1].createdAt,
    id: rows[FILTERED_COMMUNITY_PAGE_SIZE - 1].id,
  });
});

test("cursor boundaries are ANDed with authoritative site visibility and association scope", async () => {
  let query: Record<string, unknown> | undefined;
  const cursor = { createdAt, id: "post-cursor" };
  const client = {
    post: {
      findMany: async (args: Record<string, unknown>) => {
        query = args;
        return [];
      },
    },
  } as unknown as Pick<PrismaClient, "post">;

  await loadCommunityPagePosts(client, { site: siteTarget.slug }, cursor);

  assert.deepEqual(query?.where, {
    AND: [
      {
        status: ContentStatus.PUBLISHED,
        type: { in: [PostType.DISCUSSION, PostType.TRIP_REPORT] },
        ...publicCommunityPostVisibility,
        site: { is: { slug: "test-harbor" } },
        shipId: null,
      },
      {
        OR: [
          { createdAt: { lt: createdAt } },
          { createdAt, id: { lt: "post-cursor" } },
        ],
      },
    ],
  });
});

test("cursor validation rejects repeated, malformed, oversized, and noncanonical values", () => {
  assert.equal(parseCommunityCursor(undefined), null);
  assert.equal(parseCommunityCursor(["one", "two"]), null);
  assert.equal(parseCommunityCursor("not-json"), null);
  assert.equal(parseCommunityCursor("a".repeat(MAX_COMMUNITY_CURSOR_LENGTH + 1)), null);
  assert.equal(parseCommunityCursor(Buffer.from(JSON.stringify({
    createdAt: "not-a-date",
    id: "post-id",
  })).toString("base64url")), null);
  assert.equal(parseCommunityCursor(Buffer.from(JSON.stringify({
    createdAt: createdAt.toISOString(),
    id: "invalid id!",
  })).toString("base64url")), null);
});

test("unfiltered community query preserves its existing visibility, types, order, and bound", async () => {
  let query: Record<string, unknown> | undefined;
  const client = {
    post: {
      findMany: async (args: Record<string, unknown>) => {
        query = args;
        return [communityRow(PostType.DISCUSSION), communityRow(PostType.TRIP_REPORT)];
      },
    },
  } as unknown as Pick<PrismaClient, "post">;

  const result = await loadCommunityPagePosts(client);

  assert.deepEqual(query?.where, {
    status: ContentStatus.PUBLISHED,
    type: { in: [PostType.DISCUSSION, PostType.TRIP_REPORT] },
    ...publicCommunityPostVisibility,
  });
  assert.deepEqual(query?.orderBy, [{ createdAt: "desc" }, { id: "desc" }]);
  assert.equal(query?.take, FILTERED_COMMUNITY_PAGE_SIZE + 1);
  assert.deepEqual(result.items.map((item) => item.typeLabel), ["Discussion", "Trip report"]);
  assert.equal(result.items[0].commentCount, 2);
  assert.equal(result.items[0].site?.name, "Test Harbor");
  assert.equal(result.items[1].authorName, "Community contributor");
  assert.deepEqual((query?.select as Record<string, unknown>)._count, {
    select: { comments: { where: { status: ContentStatus.PUBLISHED } } },
  });
});

test("combined filters and oldest pagination use the ship's museum and a stable ascending boundary", async () => {
  const filters = parseCommunityFilters({ ship: "uss-test", site: "test-harbor", sort: "oldest", type: "trip-report" });
  assert.ok(filters);
  assert.equal(communityHref(filters, "next"), "/community?type=trip-report&ship=uss-test&site=test-harbor&sort=oldest&cursor=next");
  assert.equal(communityHref({ ...filters, ship: undefined }), "/community?type=trip-report&site=test-harbor&sort=oldest");
  assert.equal(communityHref({}), "/community");
  let query: Record<string, unknown> | undefined;
  const client = {
    post: { findMany: async (args: Record<string, unknown>) => { query = args; return []; } },
  } as unknown as Pick<PrismaClient, "post">;
  await loadCommunityPagePosts(client, filters, { createdAt, id: "post-id" });
  assert.deepEqual(query?.where, {
    AND: [
      {
        status: ContentStatus.PUBLISHED,
        ...publicCommunityPostVisibility,
        type: PostType.TRIP_REPORT,
        ship: { is: { slug: "uss-test", site: { is: { slug: "test-harbor" } } } },
        siteId: null,
      },
      { OR: [{ createdAt: { gt: createdAt } }, { createdAt, id: { gt: "post-id" } }] },
    ],
  });
  assert.deepEqual(query?.orderBy, [{ createdAt: "asc" }, { id: "asc" }]);
});

test("feed accepts canonical defaults and rejects invalid types, sort orders and entity slugs", () => {
  assert.equal(communityHref(parseCommunityFilters({ type: "all", sort: "latest" })!), "/community");
  for (const query of [{ type: "article" }, { sort: ["oldest"] }, { ship: "../bad" }, { site: ["a", "b"] }]) {
    assert.equal(parseCommunityFilters(query), null);
  }
});
