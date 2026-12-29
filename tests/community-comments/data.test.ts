import assert from "node:assert/strict";
import test from "node:test";

import {
  loadPublishedCommentThreadsForPost,
  type CommentReadClient,
} from "../../lib/community-comments/data";

test("comment reads return null without querying comments when the published post is unavailable", async () => {
  let commentQueryCount = 0;
  const client = {
    post: { findFirst: async () => null },
    comment: { findMany: async () => { commentQueryCount += 1; return []; } },
  } as unknown as CommentReadClient;

  assert.equal(await loadPublishedCommentThreadsForPost(client, "post-id"), null);
  assert.equal(commentQueryCount, 0);
});

test("thread reads enforce published post, parent, reply, and same-post visibility", async () => {
  let postQuery: unknown;
  const commentQueries: unknown[] = [];
  const client = {
    post: { findFirst: async (args: unknown) => { postQuery = args; return { id: "post-id" }; } },
    comment: {
      findMany: async (args: unknown) => {
        commentQueries.push(args);
        return [];
      },
    },
  } as unknown as CommentReadClient;

  assert.deepEqual(await loadPublishedCommentThreadsForPost(client, "post-id"), []);
  assert.deepEqual(postQuery, {
    where: { id: "post-id", status: "PUBLISHED" },
    select: { id: true },
  });

  const [publishedQuery, deletedQuery] = commentQueries as Array<{
    where: Record<string, unknown>;
    select: Record<string, unknown>;
    orderBy: unknown;
  }>;
  assert.deepEqual(publishedQuery.where, {
    postId: "post-id",
    parentId: null,
    status: "PUBLISHED",
  });
  assert.deepEqual(deletedQuery.where, {
    postId: "post-id",
    parentId: null,
    OR: [
      { status: "DELETED" },
      { status: "HIDDEN", moderationActions: { some: { action: "REMOVE" } } },
    ],
    replies: { some: { postId: "post-id", status: "PUBLISHED" } },
  });
  assert.deepEqual(publishedQuery.orderBy, [{ createdAt: "asc" }, { id: "asc" }]);
  assert.deepEqual(deletedQuery.orderBy, [{ createdAt: "asc" }, { id: "asc" }]);

  const publishedReplies = publishedQuery.select.replies as {
    where: unknown;
    orderBy: unknown;
  };
  const deletedReplies = deletedQuery.select.replies as {
    where: unknown;
    orderBy: unknown;
  };
  assert.deepEqual(publishedReplies.where, { status: "PUBLISHED", postId: "post-id" });
  assert.deepEqual(deletedReplies.where, { status: "PUBLISHED", postId: "post-id" });
  assert.deepEqual(publishedReplies.orderBy, [{ createdAt: "asc" }, { id: "asc" }]);
  assert.equal(publishedQuery.select.authorId, true);
  assert.equal((publishedQuery.select.replies as { select: { authorId: boolean } }).select.authorId, true);
  assert.equal("body" in deletedQuery.select, false);
  assert.equal("author" in deletedQuery.select, false);
  assert.equal("authorId" in deletedQuery.select, false);
});

test("thread reads map replies, tombstones, safe authors, and deterministic parent order", async () => {
  const early = new Date("2026-10-29T10:00:00.000Z");
  const middle = new Date("2026-10-29T11:00:00.000Z");
  const late = new Date("2026-10-29T12:00:00.000Z");
  const client = {
    post: { findFirst: async () => ({ id: "post-id" }) },
    comment: {
      findMany: async (args: { where: { status: string } }) => args.where.status === "PUBLISHED"
        ? [{
            id: "published-parent",
            body: "Parent body",
            createdAt: late,
            authorId: "viewer-id",
            author: { displayName: "  Captain  ", avatarUrl: "javascript:alert(1)" },
            replies: [{
              id: "reply-two",
              body: "Reply body",
              createdAt: late,
              authorId: "viewer-id",
              author: { displayName: " " },
            }],
          }]
        : [{
            id: "deleted-parent",
            createdAt: early,
            replies: [{
              id: "reply-one",
              body: "Visible reply",
              createdAt: middle,
              authorId: "other-user-id",
              author: { displayName: "Sailor", username: "sailor", avatarUrl: "https://example.org/sailor.webp" },
            }],
          }],
    },
  } as unknown as CommentReadClient;

  assert.deepEqual(await loadPublishedCommentThreadsForPost(client, "post-id", "viewer-id"), [
    {
      kind: "deleted",
      id: "deleted-parent",
      replies: [{
        id: "reply-one",
        body: "Visible reply",
        createdAt: middle,
        authorUsername: "sailor",
        avatarUrl: "https://example.org/sailor.webp",
        authorName: "Sailor",
        canManage: false,
      }],
    },
    {
      kind: "published",
      id: "published-parent",
      body: "Parent body",
      createdAt: late,
      authorUsername: null,
      avatarUrl: null,
      authorName: "Captain",
      canManage: true,
      replies: [{
        id: "reply-two",
        body: "Reply body",
        createdAt: late,
        authorUsername: null,
        avatarUrl: null,
        authorName: "Community contributor",
        canManage: true,
      }],
    },
  ]);
});
