import assert from "node:assert/strict";
import test from "node:test";
import { ContentStatus } from "@prisma/client";

import {
  ACTIVITY_PAGE_SIZE,
  loadMyComments,
  loadResponsesToMe,
  type AccountActivityReadClient,
} from "../../lib/account-activity";
import { encodeCommunityCursor, parseCommunityCursor, MAX_COMMUNITY_CURSOR_LENGTH } from "../../lib/community-data";
import { profileDestination } from "../../lib/identity";
import { commentAnchorId, commentDeepLink } from "../../lib/community-comments/links";

const createdAt = new Date("2026-10-30T12:00:00.000Z");
const commentRow = (
  index: number,
  options: { parentStatus?: ContentStatus | null } = {},
) => ({
  id: `comment-${String(index).padStart(2, "0")}`,
  body: `Comment body ${index}`,
  createdAt: new Date(createdAt.getTime() - index * 1_000),
  parentId: options.parentStatus === undefined ? null : `parent-${index}`,
  parent: options.parentStatus === undefined || options.parentStatus === null
    ? null
    : { status: options.parentStatus },
  post: {
    id: `post-${index}`,
    title: `Post ${index}`,
    ship: index === 0 ? { name: "USS Test", slug: "uss-test" } : null,
    site: index === 1 ? { name: "Test Harbor", slug: "test-harbor" } : null,
  },
});

const responseRow = (
  index: number,
  options: {
    id?: string;
    parentStatus?: ContentStatus | null;
    authorName?: string | null;
    createdAt?: Date;
  } = {},
) => ({
  id: options.id ?? `response-${String(index).padStart(2, "0")}`,
  body: `Response body ${index}`,
  createdAt: options.createdAt ?? new Date(createdAt.getTime() - index * 1_000),
  parentId: options.parentStatus === undefined ? null : `parent-${index}`,
  parent: options.parentStatus === undefined || options.parentStatus === null
    ? null
    : { status: options.parentStatus },
  author: { displayName: options.authorName === undefined ? `Responder ${index}` : options.authorName },
  post: {
    id: `response-post-${index}`,
    title: `Response post ${index}`,
    ship: null,
    site: null,
  },
});

test("header and legacy activity redirect share one destination without a return loop", () => {
  assert.equal(profileDestination(null), "/auth/login");
  assert.equal(profileDestination({ username: null }), "/account/complete");
  assert.equal(profileDestination({ username: "marina" }), "/u/marina");
});

test("cursor parsing round-trips valid values and rejects malformed input", () => {
  const encoded = encodeCommunityCursor({ createdAt, id: "valid-id_123" });

  assert.deepEqual(parseCommunityCursor(encoded), { createdAt, id: "valid-id_123" });
  assert.equal(parseCommunityCursor(undefined), null);
  assert.equal(parseCommunityCursor([encoded]), null);
  assert.equal(parseCommunityCursor("not-json"), null);
  assert.equal(parseCommunityCursor(Buffer.from(JSON.stringify({
    createdAt: "not-a-date",
    id: "valid-id",
  })).toString("base64url")), null);
  assert.equal(parseCommunityCursor(Buffer.from(JSON.stringify({
    createdAt: createdAt.toISOString(),
    id: "invalid id!",
  })).toString("base64url")), null);
  assert.equal(parseCommunityCursor("a".repeat(MAX_COMMUNITY_CURSOR_LENGTH + 1)), null);
});

test("comment reads enforce published posts, comments, and eligible top-level parents", async () => {
  let query: Record<string, unknown> | undefined;
  const rows = [
    commentRow(0),
    commentRow(1, { parentStatus: ContentStatus.PUBLISHED }),
    commentRow(2, { parentStatus: ContentStatus.DELETED }),
  ];
  const client = {
    comment: {
      findMany: async (args: Record<string, unknown>) => {
        query = args;
        return rows;
      },
    },
  } as unknown as AccountActivityReadClient;

  const page = await loadMyComments(client, "verified-user-id", null);

  assert.deepEqual(query?.where, {
    authorId: "verified-user-id",
    status: ContentStatus.PUBLISHED,
    post: { status: ContentStatus.PUBLISHED },
    OR: [
      { parentId: null },
      {
        parent: {
          is: {
            parentId: null,
            OR: [
              { status: { in: [ContentStatus.PUBLISHED, ContentStatus.DELETED] } },
              { status: "HIDDEN", moderationActions: { some: { action: "REMOVE" } } },
            ],
          },
        },
      },
    ],
  });
  assert.deepEqual(query?.orderBy, [{ createdAt: "desc" }, { id: "desc" }]);
  assert.equal(query?.take, ACTIVITY_PAGE_SIZE + 1);
  assert.equal(page.items[0]?.kind, "comment");
  assert.equal(page.items[1]?.kind, "reply");
  assert.equal(page.items[2]?.parentDeleted, true);
  assert.equal(page.items[2]?.conversationHref, "/community/posts/post-2#comment-comment-02");

  const select = query?.select as { parent: { select: Record<string, unknown> } };
  assert.deepEqual(select.parent.select, { status: true });
  assert.equal("body" in select.parent.select, false);
  assert.equal("author" in select.parent.select, false);
});

test("comment link helpers keep profile URLs and DOM IDs consistent", () => {
  assert.equal(commentAnchorId("comment-id"), "comment-comment-id");
  assert.equal(
    commentDeepLink("post-id", "comment-id"),
    "/community/posts/post-id#comment-comment-id",
  );
});

test("response reads select only published non-self responses in eligible public threads", async () => {
  let query: Record<string, unknown> | undefined;
  const rows = [
    responseRow(0, { parentStatus: ContentStatus.PUBLISHED }),
    responseRow(1, { parentStatus: ContentStatus.DELETED }),
    responseRow(2),
  ];
  const client = {
    comment: {
      findMany: async (args: Record<string, unknown>) => {
        query = args;
        return rows;
      },
    },
  } as unknown as AccountActivityReadClient;

  const page = await loadResponsesToMe(client, "verified-user-id", null);

  assert.deepEqual(query?.where, {
    authorId: { not: "verified-user-id" },
    status: ContentStatus.PUBLISHED,
    post: { status: ContentStatus.PUBLISHED },
    OR: [
      {
        parentId: null,
        post: {
          authorId: "verified-user-id",
          status: ContentStatus.PUBLISHED,
        },
      },
      {
        parent: {
          is: {
            authorId: "verified-user-id",
            parentId: null,
            OR: [
              { status: { in: [ContentStatus.PUBLISHED, ContentStatus.DELETED] } },
              { status: "HIDDEN", moderationActions: { some: { action: "REMOVE" } } },
            ],
          },
        },
      },
    ],
  });
  assert.deepEqual(query?.orderBy, [{ createdAt: "desc" }, { id: "desc" }]);
  assert.equal(query?.take, ACTIVITY_PAGE_SIZE + 1);
  assert.deepEqual(page.items.map((item) => item.label), [
    "Reply to your comment",
    "Reply in a deleted-comment thread",
    "Comment on your post",
  ]);
  assert.equal(page.items[0]?.conversationHref, "/community/posts/response-post-0#comment-response-00");

  const select = query?.select as {
    parent: { select: Record<string, unknown> };
    author: { select: Record<string, unknown> };
  };
  assert.deepEqual(select.parent.select, { status: true });
  assert.equal("body" in select.parent.select, false);
  assert.equal("author" in select.parent.select, false);
  assert.deepEqual(select.author.select, { displayName: true, avatarUrl: true, username: true });
});

test("response query excludes third-level parents and keeps cursor filters authoritative", async () => {
  let query: Record<string, unknown> | undefined;
  const client = {
    comment: {
      findMany: async (args: Record<string, unknown>) => {
        query = args;
        return [];
      },
    },
  } as unknown as AccountActivityReadClient;
  const cursor = { createdAt, id: "response-cursor" };

  await loadResponsesToMe(client, "verified-user-id", cursor);

  const where = query?.where as { AND: Array<Record<string, unknown>> };
  const visibility = where.AND[0] as {
    authorId: unknown;
    status: unknown;
    post: unknown;
    OR: Array<Record<string, unknown>>;
  };
  assert.deepEqual(visibility.authorId, { not: "verified-user-id" });
  assert.equal(visibility.status, ContentStatus.PUBLISHED);
  assert.deepEqual(visibility.post, { status: ContentStatus.PUBLISHED });
  assert.deepEqual(
    ((visibility.OR[1].parent as { is: Record<string, unknown> }).is).parentId,
    null,
  );
  assert.deepEqual(where.AND[1], {
    OR: [
      { createdAt: { lt: createdAt } },
      { createdAt, id: { lt: "response-cursor" } },
    ],
  });
});

test("responses are deduplicated by comment ID and preserve deterministic query order", async () => {
  const first = responseRow(0, {
    id: "same-response",
    parentStatus: ContentStatus.PUBLISHED,
    createdAt,
  });
  const duplicate = {
    ...first,
    body: "Duplicate should not render",
  };
  const tied = responseRow(1, {
    id: "earlier-id",
    createdAt,
  });
  const client = {
    comment: { findMany: async () => [first, duplicate, tied] },
  } as unknown as AccountActivityReadClient;

  const page = await loadResponsesToMe(client, "verified-user-id", null);

  assert.deepEqual(page.items.map((item) => item.id), ["same-response", "earlier-id"]);
  assert.equal(page.items[0]?.excerpt, "Response body 0");
});

test("response pagination returns 20 items and uses the last visible response as its cursor", async () => {
  const rows = Array.from(
    { length: ACTIVITY_PAGE_SIZE + 1 },
    (_, index) => responseRow(index, { parentStatus: ContentStatus.PUBLISHED }),
  );
  const client = {
    comment: { findMany: async () => rows },
  } as unknown as AccountActivityReadClient;

  const page = await loadResponsesToMe(client, "verified-user-id", null);

  assert.equal(page.items.length, ACTIVITY_PAGE_SIZE);
  assert.deepEqual(parseCommunityCursor(page.nextCursor ?? undefined), {
    createdAt: rows[ACTIVITY_PAGE_SIZE - 1].createdAt,
    id: rows[ACTIVITY_PAGE_SIZE - 1].id,
  });
});

test("comment cursor boundaries are combined with visibility instead of replacing it", async () => {
  let query: Record<string, unknown> | undefined;
  const client = {
    comment: {
      findMany: async (args: Record<string, unknown>) => {
        query = args;
        return [];
      },
    },
  } as unknown as AccountActivityReadClient;
  const cursor = { createdAt, id: "comment-cursor" };

  await loadMyComments(client, "verified-user-id", cursor);

  const where = query?.where as { AND: Array<Record<string, unknown>> };
  assert.equal(where.AND[0].authorId, "verified-user-id");
  assert.equal(where.AND[0].status, ContentStatus.PUBLISHED);
  assert.deepEqual(where.AND[0].post, { status: ContentStatus.PUBLISHED });
  assert.deepEqual(where.AND[1], {
    OR: [
      { createdAt: { lt: createdAt } },
      { createdAt, id: { lt: "comment-cursor" } },
    ],
  });
});

test("comment pagination is bounded to 20 visible items", async () => {
  const rows = Array.from({ length: ACTIVITY_PAGE_SIZE + 1 }, (_, index) => commentRow(index));
  const client = {
    comment: { findMany: async () => rows },
  } as unknown as AccountActivityReadClient;

  const page = await loadMyComments(client, "verified-user-id", null);

  assert.equal(page.items.length, ACTIVITY_PAGE_SIZE);
  assert.deepEqual(parseCommunityCursor(page.nextCursor ?? undefined), {
    createdAt: rows[ACTIVITY_PAGE_SIZE - 1].createdAt,
    id: rows[ACTIVITY_PAGE_SIZE - 1].id,
  });
});
