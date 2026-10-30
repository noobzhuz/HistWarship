import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma } from "@prisma/client";

import {
  executeDeleteComment,
  executeEditComment,
  type CommentManagementDependencies,
} from "../../lib/community-comments/mutations";

const secretBody = "Private edited comment body";
const createdAt = new Date("2026-10-29T12:00:00.000Z");

const editFormData = (body = secretBody) => {
  const formData = new FormData();
  formData.set("body", body);
  return formData;
};

type CommentRecord = {
  id: string;
  body: string;
  status: "PUBLISHED" | "HIDDEN" | "DRAFT" | "DELETED";
  authorId: string;
  postId: string;
  parentId: string | null;
  createdAt: Date;
  metadata: string;
  replies: string[];
};

type HarnessOptions = {
  authenticated?: boolean;
  profileExists?: boolean;
  postStatus?: "PUBLISHED" | "HIDDEN" | "DRAFT" | "DELETED";
  record?: Partial<CommentRecord>;
  updateError?: unknown;
};

function createManagementHarness(options: HarnessOptions = {}) {
  const record: CommentRecord = {
    id: "comment-id",
    body: "Original body",
    status: "PUBLISHED",
    authorId: "verified-user-id",
    postId: "post-id",
    parentId: null,
    createdAt,
    metadata: "must remain unchanged",
    replies: ["reply-one", "reply-two"],
    ...options.record,
  };
  const calls = {
    transactionCount: 0,
    updateArgs: [] as Array<{
      where: {
        id: string;
        postId: string;
        authorId: string;
        status: string;
        post: { status: string };
      };
      data: { body?: string; status?: string };
    }>,
    logs: [] as Array<{ message: string; details: { name: string; code?: string } }>,
  };

  const transaction = {
    userProfile: {
      findUnique: async () => options.profileExists === false ? null : { id: "verified-user-id" },
    },
    comment: {
      updateMany: async (args: (typeof calls.updateArgs)[number]) => {
        calls.updateArgs.push(args);
        if (options.updateError) throw options.updateError;

        const matches =
          record.id === args.where.id &&
          record.postId === args.where.postId &&
          record.authorId === args.where.authorId &&
          record.status === args.where.status &&
          (options.postStatus ?? "PUBLISHED") === args.where.post.status;

        if (!matches) return { count: 0 };
        if (args.data.body !== undefined) record.body = args.data.body;
        if (args.data.status !== undefined) record.status = args.data.status as CommentRecord["status"];
        return { count: 1 };
      },
    },
  } as unknown as Prisma.TransactionClient;

  const dependencies: CommentManagementDependencies = {
    requireUser: async () => {
      if (options.authenticated === false) throw new Error("private-session-token");
      return { id: "verified-user-id" };
    },
    runTransaction: async (operation) => {
      calls.transactionCount += 1;
      return operation(transaction);
    },
    logError: (message, details) => calls.logs.push({ message, details }),
  };

  return { dependencies, calls, record };
}

test("owner edit changes only the normalized body and ignores forged metadata", async () => {
  const formData = editFormData("  Updated body\r\nsecond line  ");
  formData.set("authorId", "forged-author");
  formData.set("role", "ADMIN");
  formData.set("status", "DELETED");
  formData.set("postId", "forged-post");
  formData.set("parentId", "forged-parent");
  const { dependencies, calls, record } = createManagementHarness({
    record: { parentId: "parent-id" },
  });
  const before = { ...record, replies: [...record.replies] };

  assert.deepEqual(
    await executeEditComment("post-id", "comment-id", formData, dependencies),
    { success: true, commentId: "comment-id" },
  );
  assert.deepEqual(calls.updateArgs, [{
    where: {
      id: "comment-id",
      postId: "post-id",
      authorId: "verified-user-id",
      status: "PUBLISHED",
      post: { status: "PUBLISHED" },
    },
    data: { body: "Updated body\nsecond line" },
  }]);
  assert.deepEqual(record, {
    ...before,
    body: "Updated body\nsecond line",
  });
});

test("owner soft-delete changes only status and preserves replies and metadata", async () => {
  const { dependencies, calls, record } = createManagementHarness();
  const before = { ...record, replies: [...record.replies] };

  assert.deepEqual(
    await executeDeleteComment("post-id", "comment-id", dependencies),
    { success: true, commentId: "comment-id" },
  );
  assert.deepEqual(calls.updateArgs[0]?.data, { status: "DELETED" });
  assert.deepEqual(record, { ...before, status: "DELETED" });
});

for (const operation of ["edit", "delete"] as const) {
  test(`guest ${operation} is rejected before a transaction`, async () => {
    const { dependencies, calls } = createManagementHarness({ authenticated: false });
    const result = operation === "edit"
      ? await executeEditComment("post-id", "comment-id", editFormData(), dependencies)
      : await executeDeleteComment("post-id", "comment-id", dependencies);
    assert.equal(result.success, false);
    assert.equal(calls.transactionCount, 0);
    assert.doesNotMatch(JSON.stringify(result), /private-session-token|Private edited/);
  });

  test(`missing-profile ${operation} is rejected before mutation`, async () => {
    const { dependencies, calls } = createManagementHarness({ profileExists: false });
    const result = operation === "edit"
      ? await executeEditComment("post-id", "comment-id", editFormData(), dependencies)
      : await executeDeleteComment("post-id", "comment-id", dependencies);
    assert.equal(result.success, false);
    assert.equal(calls.updateArgs.length, 0);
  });
}

for (const [description, options] of [
  ["non-owner comment", { record: { authorId: "other-user-id" } }],
  ["wrong post", { record: { postId: "other-post" } }],
  ["unpublished post", { postStatus: "HIDDEN" }],
  ["hidden comment", { record: { status: "HIDDEN" } }],
  ["draft comment", { record: { status: "DRAFT" } }],
  ["deleted comment", { record: { status: "DELETED" } }],
] as const) {
  for (const operation of ["edit", "delete"] as const) {
    test(`${operation} rejects a ${description}`, async () => {
      const { dependencies, record } = createManagementHarness(options);
      const before = { ...record, replies: [...record.replies] };
      const result = operation === "edit"
        ? await executeEditComment("post-id", "comment-id", editFormData(), dependencies)
        : await executeDeleteComment("post-id", "comment-id", dependencies);
      assert.equal(result.success, false);
      assert.deepEqual(record, before);
      if (!result.success) assert.match(result.state.message ?? "", /no longer available/);
    });
  }
}

test("authentication is checked before edit validation", async () => {
  const { dependencies, calls } = createManagementHarness({ authenticated: false });
  const result = await executeEditComment("post-id", "comment-id", editFormData(" "), dependencies);
  assert.equal(result.success, false);
  assert.equal(calls.transactionCount, 0);
  if (!result.success) assert.match(result.state.message ?? "", /account|session/);
});

test("invalid edits use shared validation without running creation quotas or a transaction", async () => {
  const { dependencies, calls } = createManagementHarness();
  const result = await executeEditComment("post-id", "comment-id", editFormData(" \r\n "), dependencies);
  assert.equal(result.success, false);
  assert.equal(calls.transactionCount, 0);
  if (!result.success) assert.ok(result.state.fieldErrors.body);
});

test("a stale edit cannot restore a comment deleted by an earlier mutation", async () => {
  const { dependencies, record } = createManagementHarness();
  assert.equal((await executeDeleteComment("post-id", "comment-id", dependencies)).success, true);
  const staleEdit = await executeEditComment("post-id", "comment-id", editFormData(), dependencies);
  const repeatedDelete = await executeDeleteComment("post-id", "comment-id", dependencies);
  assert.equal(staleEdit.success, false);
  assert.equal(repeatedDelete.success, false);
  assert.equal(record.status, "DELETED");
  assert.equal(record.body, "Original body");
});

test("P2034 edit conflicts return a safe response without submitted content", async () => {
  const { dependencies, calls } = createManagementHarness({ updateError: { code: "P2034" } });
  const result = await executeEditComment("post-id", "comment-id", editFormData(), dependencies);
  assert.equal(result.success, false);
  assert.equal(calls.logs.length, 0);
  assert.doesNotMatch(JSON.stringify(result), new RegExp(secretBody));
  if (!result.success) assert.match(result.state.message ?? "", /same time/);
});

test("generic management failures log only safe details and return no submitted body", async () => {
  const databaseError = Object.assign(new Error(secretBody), {
    code: "P9999",
    token: "private-token",
  });
  const { dependencies, calls } = createManagementHarness({ updateError: databaseError });
  const result = await executeEditComment("post-id", "comment-id", editFormData(), dependencies);

  assert.equal(result.success, false);
  assert.doesNotMatch(JSON.stringify(result), new RegExp(secretBody));
  assert.deepEqual(calls.logs, [{
    message: "Comment management failed.",
    details: { name: "Error", code: "P9999" },
  }]);
  assert.doesNotMatch(JSON.stringify(calls.logs), /private-token|Private edited/);
});
