import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { PrismaClient } from "@prisma/client";
import { moderate, removedContent, type ModerationRequest } from "../../lib/moderation";
import { CommentsSection } from "../../app/community/posts/[id]/comments/comments-section";
import { ModerationControl } from "../../components/community/moderation-control";

const authenticate = async () => ({ id: "verified" });
const admin = { role: "ADMIN" };
const remove: ModerationRequest = { action: "REMOVE", postId: "post", commentId: null, revision: 10 };
const removal = {
  postId: "post", commentId: null, revision: new Date(10),
  action: "REMOVE", previousStatus: "PUBLISHED", newStatus: "HIDDEN",
};

function fixture(role = "ADMIN", commentId: string | null = null) {
  const state = {
    status: "PUBLISHED", updatedAt: new Date(10), failAudit: false, postPublished: true,
    events: [] as (Omit<typeof removal, "commentId"> & { commentId: string | null; actorId: string })[],
  };
  const db = {
    async $transaction(run: (tx: unknown) => Promise<void>, options: unknown) {
      assert.deepEqual(options, { isolationLevel: "Serializable" });
      const draft = structuredClone(state);
      const updateMany = async ({ where, data }: {
        where: { id: string; status: string; updatedAt: Date; postId?: string; post?: { status: string } };
        data: { status: string; updatedAt: Date };
      }) => {
        assert.equal("authorId" in where, false);
        if (commentId && (where.postId !== "post" || where.post?.status !== "PUBLISHED" || !state.postPublished)) return { count: 0 };
        if (where.id !== (commentId ?? "post") || where.status !== state.status ||
            where.updatedAt.getTime() !== state.updatedAt.getTime()) return { count: 0 };
        Object.assign(draft, data);
        return { count: 1 };
      };
      await run({
        $queryRaw: async (sql: TemplateStringsArray, id: string) => {
          assert.match(sql.join(""), /FOR SHARE/);
          assert.equal(id, "verified");
          return role ? [{ role }] : [];
        },
        post: commentId ? {} : { updateMany },
        comment: commentId ? { updateMany } : {},
        moderationAction: {
          findFirst: async (args: { where: unknown; orderBy: unknown }) => {
            assert.deepEqual(args.where, { postId: "post", commentId });
            assert.deepEqual(args.orderBy, { id: "desc" });
            return state.events.at(-1);
          },
          create: async ({ data }: { data: typeof state.events[number] }) => {
            if (state.failAudit) throw new Error("Audit failed");
            draft.events.push(data);
          },
        },
      });
      Object.assign(state, draft);
    },
  } as unknown as PrismaClient;
  return { db, state };
}

for (const role of ["USER", "MODERATOR", ""]) {
  test("rejects forged admin request for " + (role || "missing profile"), async () => {
    const { db, state } = fixture(role);
    const forged = { ...remove, actorId: "forged", role: "ADMIN" };
    await assert.rejects(moderate(db, authenticate, forged), /unavailable/);
    await assert.rejects(removedContent(db, { role }), /unavailable/);
    assert.equal(state.events.length, 0);
    assert.equal(state.status, "PUBLISHED");
  });
}

test("guest, malformed action and mismatched post are refused", async () => {
  const { db } = fixture("ADMIN", "reply");
  await assert.rejects(moderate(db, async () => { throw new Error("guest"); }, remove), /guest/);
  await assert.rejects(removedContent(db, null), /unavailable/);
  await assert.rejects(moderate(db, authenticate, { ...remove, action: "DELETE" } as unknown as ModerationRequest), /unavailable/);
  await assert.rejects(moderate(db, authenticate, { ...remove, commentId: "reply", postId: "other" }), /unavailable/);
});

for (const commentId of [null, "parent", "reply"]) {
  test("conditional audited removal and restoration of " + (commentId ?? "post"), async () => {
    const { db, state } = fixture("ADMIN", commentId);
    const request = { ...remove, commentId };
    await moderate(db, authenticate, request);
    assert.equal(state.status, "HIDDEN");
    assert.deepEqual(state.events, [{ ...removal, commentId, actorId: "verified", revision: state.updatedAt }]);
    await assert.rejects(moderate(db, authenticate, request), /unavailable/);
    const restore = { ...request, action: "RESTORE" as const, revision: state.updatedAt.getTime() };
    await moderate(db, authenticate, restore);
    assert.equal(state.status, "PUBLISHED");
    assert.deepEqual(state.events[1], { ...removal, commentId, actorId: "verified", revision: state.updatedAt,
      action: "RESTORE", previousStatus: "HIDDEN", newStatus: "PUBLISHED" });
    state.status = "HIDDEN";
    await assert.rejects(moderate(db, authenticate, restore), /unavailable/);
    assert.equal(state.events.length, 2);
  });
}

test("audit insertion failure rolls back the mutation and stale versions cannot remove", async () => {
  const { db, state } = fixture();
  state.failAudit = true;
  await assert.rejects(moderate(db, authenticate, remove), /Audit failed/);
  assert.equal(state.status, "PUBLISHED");
  state.failAudit = false;
  await assert.rejects(moderate(db, authenticate, { ...remove, revision: 9 }), /unavailable/);
  assert.equal(state.events.length, 0);
});

test("restore requires exact latest removal, target, revision and hidden state", async () => {
  for (const event of [null, { postId: "other" }, { commentId: "other" }, { revision: new Date(9) }, { action: "RESTORE" }, { newStatus: "DELETED" }]) {
    const { db, state } = fixture();
    state.status = "HIDDEN";
    if (event) state.events.push({ ...removal, actorId: "verified", ...event });
    await assert.rejects(moderate(db, authenticate, { ...remove, action: "RESTORE" }), /unavailable/);
  }
  for (const status of ["DELETED", "DRAFT", "PUBLISHED"]) {
    const { db, state } = fixture();
    state.status = status;
    state.events.push({ ...removal, actorId: "verified" });
    await assert.rejects(moderate(db, authenticate, { ...remove, action: "RESTORE" }), /unavailable/);
  }
});

test("removed filters omit legacy rows, stale history and private audit fields", async () => {
  for (const commentId of [null, "reply"]) {
    const event = { ...removal, commentId, actorId: "private" };
    const row = { id: commentId ?? "post", title: "Title", parentId: "parent", body: "Content", updatedAt: new Date(10) };
    const findMany = async () => [[], [event], [{ ...event, revision: new Date(2) }]].map(moderationActions => ({ ...row, moderationActions }));
    const db = { post: { findMany }, comment: { findMany } } as unknown as PrismaClient;
    const items = await removedContent(db, admin, commentId ? "post" : undefined);
    assert.deepEqual(items, [{ postId: "post", commentId, title: commentId ? "Reply" : "Title", body: "Content", revision: 10 }]);
  }
});

test("moderated tombstone keeps visible replies and separates admin confirmation from author controls", () => {
  const render = (isAdmin: boolean) => renderToStaticMarkup(<CommentsSection admin={isAdmin}
    viewerName={null} successMessage={null} postId="post" threads={[{
      id: "parent", kind: "removed", replies: [{ id: "reply", body: "Still visible", authorName: "A",
        authorUsername: null, avatarUrl: null, createdAt: new Date(), updatedAt: new Date(), canManage: false }],
    }]} />);
  assert.match(render(false), /Comment removed by an administrator[\s\S]*Still visible/);
  assert.doesNotMatch(render(false), /<dialog|Remove reply/);
  assert.match(render(true), /<dialog[\s\S]*Confirm removal/);
  assert.doesNotMatch(render(true), />Edit<|>Delete</);
  assert.match(renderToStaticMarkup(<ModerationControl {...remove} action="RESTORE" label="post" />), /<dialog[\s\S]*Confirm restoration/);
});
