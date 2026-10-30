import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma } from "@prisma/client";

import {
  executeCreateReply,
  executeCreateTopLevelComment,
  type CommentMutationDependencies,
} from "../../lib/community-comments/mutations";

const now = new Date("2026-10-29T12:00:00.000Z");
const secretBody = "A private submitted comment body";

const validFormData = (body = secretBody) => {
  const formData = new FormData();
  formData.set("body", body);
  return formData;
};

type HarnessOptions = {
  authenticated?: boolean;
  profileExists?: boolean;
  postExists?: boolean;
  duplicateBodies?: string[];
  latestCommentAt?: Date | null;
  hourlyCount?: number;
  dailyCount?: number;
  transactionError?: unknown;
  createError?: unknown;
  parentLockError?: unknown;
  parentRecord?: null | {
    id: string;
    postId: string;
    parentId: string | null;
    status: "PUBLISHED" | "HIDDEN" | "DRAFT" | "DELETED";
  };
};

function createHarness(options: HarnessOptions = {}) {
  const calls = {
    transactionCount: 0,
    postQuery: undefined as unknown,
    parentQuery: undefined as unknown,
    duplicateQuery: undefined as unknown,
    latestQuery: undefined as unknown,
    countQueries: [] as unknown[],
    create: undefined as unknown,
    logs: [] as Array<{ message: string; details: { name: string; code?: string } }>,
  };
  let countIndex = 0;
  const parentRecord = options.parentRecord === undefined
    ? { id: "parent-id", postId: "post-id", parentId: null, status: "PUBLISHED" as const }
    : options.parentRecord;

  const transaction = {
    $queryRaw: async (query: { values: unknown[] }) => {
      calls.parentQuery = query;
      if (options.parentLockError) throw options.parentLockError;

      const [requestedParentId, requestedPostId, requestedStatus] = query.values;
      return parentRecord &&
        parentRecord.id === requestedParentId &&
        parentRecord.postId === requestedPostId &&
        parentRecord.parentId === null &&
        parentRecord.status === requestedStatus
        ? [{ id: parentRecord.id }]
        : [];
    },
    userProfile: {
      findUnique: async () => options.profileExists === false ? null : { id: "profile-id" },
    },
    post: {
      findFirst: async (args: unknown) => {
        calls.postQuery = args;
        return options.postExists === false ? null : { id: "post-id" };
      },
    },
    comment: {
      findMany: async (args: unknown) => {
        calls.duplicateQuery = args;
        return (options.duplicateBodies ?? []).map((body) => ({ body }));
      },
      findFirst: async (args: unknown) => {
        calls.latestQuery = args;
        return options.latestCommentAt ? { createdAt: options.latestCommentAt } : null;
      },
      count: async (args: unknown) => {
        calls.countQueries.push(args);
        const values = [options.hourlyCount ?? 0, options.dailyCount ?? 0];
        return values[countIndex++] ?? 0;
      },
      create: async (args: unknown) => {
        calls.create = args;
        if (options.createError) throw options.createError;
        return { id: "comment-id" };
      },
    },
  } as unknown as Prisma.TransactionClient;

  const dependencies: CommentMutationDependencies = {
    requireUser: async () => {
      if (options.authenticated === false) throw new Error("No session token should leak");
      return { id: "verified-user-id" };
    },
    now: () => now,
    runTransaction: async (operation) => {
      calls.transactionCount += 1;
      if (options.transactionError) throw options.transactionError;
      return operation(transaction);
    },
    logError: (message, details) => calls.logs.push({ message, details }),
  };

  return { dependencies, calls };
}

test("guest comment submission is rejected before a transaction", async () => {
  const { dependencies, calls } = createHarness({ authenticated: false });
  const result = await executeCreateTopLevelComment("post-id", validFormData(), dependencies);
  assert.equal(result.success, false);
  assert.equal(calls.transactionCount, 0);
  assert.doesNotMatch(JSON.stringify(result), new RegExp(secretBody));
});

test("missing profile comment submission is rejected", async () => {
  const { dependencies, calls } = createHarness({ profileExists: false });
  const result = await executeCreateTopLevelComment("post-id", validFormData(), dependencies);
  assert.equal(result.success, false);
  assert.equal(calls.create, undefined);
  if (!result.success) assert.match(result.state.message ?? "", /account|session/);
});

test("unpublished or missing target post is rejected", async () => {
  const { dependencies, calls } = createHarness({ postExists: false });
  const result = await executeCreateTopLevelComment("post-id", validFormData(), dependencies);
  assert.equal(result.success, false);
  assert.equal(calls.create, undefined);
  assert.deepEqual(calls.postQuery, {
    where: { id: "post-id", status: "PUBLISHED" },
    select: { id: true },
  });
});

test("successful creation ignores forged metadata and writes verified top-level published values", async () => {
  const formData = validFormData("  Safe body\r\nsecond line  ");
  formData.set("authorId", "forged-author");
  formData.set("role", "ADMIN");
  formData.set("status", "HIDDEN");
  formData.set("parentId", "forged-parent");
  formData.set("postId", "forged-post");
  formData.set("type", "ARTICLE");
  const { dependencies, calls } = createHarness();
  const result = await executeCreateTopLevelComment("post-id", formData, dependencies);

  assert.deepEqual(result, { success: true, commentId: "comment-id" });
  assert.deepEqual(calls.create, {
    data: {
      body: "Safe body\nsecond line",
      authorId: "verified-user-id",
      postId: "post-id",
      parentId: null,
      status: "PUBLISHED",
    },
    select: { id: true },
  });
  const duplicateWhere = (calls.duplicateQuery as { where: Record<string, unknown> }).where;
  assert.equal(duplicateWhere.parentId, null);
  assert.equal("status" in duplicateWhere, false);
  for (const query of calls.countQueries as Array<{ where: Record<string, unknown> }>) {
    assert.equal("status" in query.where, false);
  }
});

test("15-second cooldown rejects a rapid comment", async () => {
  const { dependencies, calls } = createHarness({
    latestCommentAt: new Date(now.getTime() - 14_999),
  });
  const result = await executeCreateTopLevelComment("post-id", validFormData(), dependencies);
  assert.equal(result.success, false);
  assert.equal(calls.create, undefined);
  if (!result.success) assert.match(result.state.message ?? "", /quickly/);
});

test("20 comments in one hour reaches the hourly limit", async () => {
  const { dependencies, calls } = createHarness({ hourlyCount: 20, dailyCount: 20 });
  const result = await executeCreateTopLevelComment("post-id", validFormData(), dependencies);
  assert.equal(result.success, false);
  assert.equal(calls.create, undefined);
});

test("50 comments in 24 hours reaches the daily limit", async () => {
  const { dependencies, calls } = createHarness({ hourlyCount: 0, dailyCount: 50 });
  const result = await executeCreateTopLevelComment("post-id", validFormData(), dependencies);
  assert.equal(result.success, false);
  assert.equal(calls.create, undefined);
});

test("normalized duplicate content in the same post and parent context is rejected", async () => {
  const { dependencies, calls } = createHarness({ duplicateBodies: ["  A\n COMMENT "] });
  const result = await executeCreateTopLevelComment("post-id", validFormData("a comment"), dependencies);
  assert.equal(result.success, false);
  assert.equal(calls.create, undefined);
  if (!result.success) assert.match(result.state.message ?? "", /same comment/);
});

test("P2034 conflicts return a generic retry message without logging content", async () => {
  const { dependencies, calls } = createHarness({ transactionError: { code: "P2034" } });
  const result = await executeCreateTopLevelComment("post-id", validFormData(), dependencies);
  assert.equal(result.success, false);
  assert.equal(calls.logs.length, 0);
  assert.doesNotMatch(JSON.stringify(result), new RegExp(secretBody));
  if (!result.success) assert.match(result.state.message ?? "", /same time/);
});

test("generic database failures log only safe details and return no submitted content", async () => {
  const databaseError = Object.assign(new Error(secretBody), {
    code: "P9999",
    token: "private-token",
    submittedBody: secretBody,
  });
  const { dependencies, calls } = createHarness({ createError: databaseError });
  const result = await executeCreateTopLevelComment("post-id", validFormData(), dependencies);

  assert.equal(result.success, false);
  assert.doesNotMatch(JSON.stringify(result), new RegExp(secretBody));
  assert.deepEqual(calls.logs, [{
    message: "Comment creation failed.",
    details: { name: "Error", code: "P9999" },
  }]);
  assert.doesNotMatch(JSON.stringify(calls.logs), /private-token|private submitted/);
});

test("valid reply creation locks an eligible parent and ignores forged metadata", async () => {
  const formData = validFormData("  Reply body\r\nsecond line  ");
  formData.set("authorId", "forged-author");
  formData.set("role", "ADMIN");
  formData.set("status", "HIDDEN");
  formData.set("parentId", "forged-parent");
  formData.set("postId", "forged-post");
  formData.set("type", "ARTICLE");
  const { dependencies, calls } = createHarness();
  const result = await executeCreateReply("post-id", "parent-id", formData, dependencies);

  assert.deepEqual(result, { success: true, commentId: "comment-id" });
  assert.deepEqual(calls.create, {
    data: {
      body: "Reply body\nsecond line",
      authorId: "verified-user-id",
      postId: "post-id",
      parentId: "parent-id",
      status: "PUBLISHED",
    },
    select: { id: true },
  });

  const parentQuery = calls.parentQuery as { sql: string; values: unknown[] };
  assert.match(parentQuery.sql, /"parentId" IS NULL/);
  assert.match(parentQuery.sql, /"status"::text/);
  assert.match(parentQuery.sql, /FOR UPDATE/);
  assert.deepEqual(parentQuery.values, ["parent-id", "post-id", "PUBLISHED"]);

  const duplicateWhere = (calls.duplicateQuery as { where: Record<string, unknown> }).where;
  assert.equal(duplicateWhere.parentId, "parent-id");
  assert.equal("status" in duplicateWhere, false);
});

test("guest reply submission is rejected before a transaction", async () => {
  const { dependencies, calls } = createHarness({ authenticated: false });
  const result = await executeCreateReply("post-id", "parent-id", validFormData(), dependencies);
  assert.equal(result.success, false);
  assert.equal(calls.transactionCount, 0);
  assert.doesNotMatch(JSON.stringify(result), new RegExp(secretBody));
});

test("missing profile reply submission is rejected", async () => {
  const { dependencies, calls } = createHarness({ profileExists: false });
  const result = await executeCreateReply("post-id", "parent-id", validFormData(), dependencies);
  assert.equal(result.success, false);
  assert.equal(calls.parentQuery, undefined);
  assert.equal(calls.create, undefined);
});

test("reply submission rejects an unpublished target post before checking its parent", async () => {
  const { dependencies, calls } = createHarness({ postExists: false });
  const result = await executeCreateReply("post-id", "parent-id", validFormData(), dependencies);
  assert.equal(result.success, false);
  assert.equal(calls.parentQuery, undefined);
  assert.equal(calls.create, undefined);
});

for (const [description, parentRecord] of [
  ["an unknown parent", null],
  ["a parent from another post", { id: "parent-id", postId: "other-post", parentId: null, status: "PUBLISHED" }],
  ["a reply used as a parent", { id: "parent-id", postId: "post-id", parentId: "top-level-id", status: "PUBLISHED" }],
  ["a hidden parent", { id: "parent-id", postId: "post-id", parentId: null, status: "HIDDEN" }],
  ["a draft parent", { id: "parent-id", postId: "post-id", parentId: null, status: "DRAFT" }],
  ["a deleted parent", { id: "parent-id", postId: "post-id", parentId: null, status: "DELETED" }],
] as const) {
  test(`reply submission rejects ${description}`, async () => {
    const { dependencies, calls } = createHarness({ parentRecord });
    const result = await executeCreateReply("post-id", "parent-id", validFormData(), dependencies);
    assert.equal(result.success, false);
    assert.equal(calls.create, undefined);
    if (!result.success) assert.match(result.state.message ?? "", /no longer available/);
  });
}

test("reply creation uses quotas shared with every comment context", async () => {
  const { dependencies, calls } = createHarness({
    latestCommentAt: new Date(now.getTime() - 14_999),
  });
  const result = await executeCreateReply("post-id", "parent-id", validFormData(), dependencies);
  assert.equal(result.success, false);
  assert.equal(calls.create, undefined);
  assert.deepEqual((calls.latestQuery as { where: unknown }).where, { authorId: "verified-user-id" });
  for (const query of calls.countQueries as Array<{ where: Record<string, unknown> }>) {
    assert.equal("parentId" in query.where, false);
    assert.equal("status" in query.where, false);
  }
});

test("reply duplicate detection is scoped to the authenticated parent context", async () => {
  const { dependencies, calls } = createHarness({ duplicateBodies: [" Same reply "] });
  const result = await executeCreateReply(
    "post-id",
    "parent-id",
    validFormData("same\nreply"),
    dependencies,
  );
  assert.equal(result.success, false);
  assert.equal(calls.create, undefined);
  const duplicateWhere = (calls.duplicateQuery as { where: Record<string, unknown> }).where;
  assert.equal(duplicateWhere.authorId, "verified-user-id");
  assert.equal(duplicateWhere.postId, "post-id");
  assert.equal(duplicateWhere.parentId, "parent-id");
});

test("a concurrent parent eligibility change surfaces a safe transaction-conflict response", async () => {
  const { dependencies, calls } = createHarness({ parentLockError: { code: "P2034" } });
  const result = await executeCreateReply("post-id", "parent-id", validFormData(), dependencies);
  assert.equal(result.success, false);
  assert.equal(calls.create, undefined);
  assert.equal(calls.logs.length, 0);
  assert.doesNotMatch(JSON.stringify(result), new RegExp(secretBody));
  if (!result.success) assert.match(result.state.message ?? "", /same time/);
});
