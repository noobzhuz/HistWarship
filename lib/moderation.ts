import { Prisma, type PrismaClient } from "@prisma/client";
import { publicCommunityPostVisibility, visibleReplyParent } from "./community-visibility";

export type ModerationRequest = {
  postId: string;
  commentId: string | null;
  action: "REMOVE" | "RESTORE";
  revision: number;
};

const latest = {
  orderBy: { id: "desc" },
  take: 1,
  select: { action: true, revision: true, previousStatus: true, newStatus: true, postId: true, commentId: true },
} as const;

type Event = Prisma.ModerationActionGetPayload<{ select: typeof latest.select }>;

export function matchesRemoval(event: Event | undefined, postId: string, commentId: string | null, updatedAt: Date) {
  return event?.action === "REMOVE" && event.previousStatus === "PUBLISHED" && event.newStatus === "HIDDEN"
    && event.postId === postId && event.commentId === commentId && event.revision.getTime() === updatedAt.getTime();
}

const validId = (id: unknown) => typeof id === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(id);

function check(ok: unknown): asserts ok {
  if (!ok) throw new Error("Moderation unavailable");
}

export async function moderate(db: PrismaClient, authenticate: () => Promise<{ id: string }>, input: ModerationRequest) {
  const { id: actorId } = await authenticate();
  const { postId, commentId, action, revision } = input;
  check(validId(postId) && (commentId === null || validId(commentId)));
  check(action === "REMOVE" || action === "RESTORE");
  check(Number.isSafeInteger(revision) && Number.isFinite(new Date(revision).getTime()));
  const previousStatus = action === "REMOVE" ? "PUBLISHED" : "HIDDEN";
  const newStatus = action === "REMOVE" ? "HIDDEN" : "PUBLISHED";
  const updatedAt = new Date(revision);

  await db.$transaction(async tx => {
    // Serialize against demotion, even when a confirmation dialog has been open for a while.
    const actors = await tx.$queryRaw<{ role: string }[]>`
      SELECT role::text FROM public."UserProfile" WHERE id = ${actorId}::uuid FOR SHARE
    `;
    check(actors.length === 1 && actors[0].role === "ADMIN");
    if (action === "RESTORE") {
      const event = await tx.moderationAction.findFirst({
        where: { postId, commentId }, orderBy: latest.orderBy, select: latest.select,
      });
      check(matchesRemoval(event ?? undefined, postId, commentId, updatedAt));
    }

    const post = { id: postId, ...publicCommunityPostVisibility };
    const version = { status: previousStatus, updatedAt } as const;
    const data = { status: newStatus, updatedAt: new Date(Math.max(Date.now(), revision + 1)) } as const;
    const result = commentId === null
      ? await tx.post.updateMany({ where: { ...post, ...version }, data })
      : await tx.comment.updateMany({
          where: {
            id: commentId, postId, ...version, post: { ...post, status: "PUBLISHED" },
            OR: [{ parentId: null }, { parent: { ...visibleReplyParent, postId } }],
          },
          data,
        });
    check(result.count === 1);
    await tx.moderationAction.create({
      data: { actorId, postId, commentId, action, previousStatus, newStatus, revision: data.updatedAt },
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

// Private, request-local filters. Never include audit rows in a client component's props.
export async function removedContent(db: PrismaClient, viewer: { role: string } | null, postId?: string) {
  check(viewer?.role === "ADMIN");
  if (!postId) {
    const posts = await db.post.findMany({
      where: { status: "HIDDEN", ...publicCommunityPostVisibility, moderationActions: { some: { commentId: null } } },
      select: {
        id: true, title: true, body: true, updatedAt: true,
        moderationActions: { ...latest, where: { commentId: null } },
      },
      orderBy: { updatedAt: "desc" },
    });
    return posts.filter(p => matchesRemoval(p.moderationActions[0], p.id, null, p.updatedAt))
      .map(p => ({ postId: p.id, commentId: null, title: p.title, body: p.body, revision: p.updatedAt.getTime() }));
  }
  const comments = await db.comment.findMany({
    where: {
      postId, status: "HIDDEN", post: { status: "PUBLISHED", ...publicCommunityPostVisibility },
      moderationActions: { some: {} },
      OR: [{ parentId: null }, { parent: { ...visibleReplyParent, postId } }],
    },
    select: { id: true, parentId: true, body: true, updatedAt: true, moderationActions: latest },
    orderBy: { updatedAt: "desc" },
  });
  return comments.filter(c => matchesRemoval(c.moderationActions[0], postId, c.id, c.updatedAt))
    .map(c => ({ postId, commentId: c.id, title: c.parentId ? "Reply" : "Comment", body: c.body, revision: c.updatedAt.getTime() }));
}
