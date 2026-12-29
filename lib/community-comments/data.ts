import { moderatedParent } from "../community-visibility";
import { authorSelect, publicAuthor, type AuthorProfile } from "../identity";
import { ContentStatus, type PrismaClient } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export type PublishedCommentReply = {
  id: string;
  body: string;
  authorName: string;
  authorUsername: string | null;
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt?: Date;
  canManage: boolean;
};

export type CommunityCommentThread =
  | {
      kind: "published";
      id: string;
      body: string;
      authorName: string;
      authorUsername: string | null;
      avatarUrl: string | null;
      createdAt: Date;
      updatedAt?: Date;
      canManage: boolean;
      replies: PublishedCommentReply[];
    }
  | {
      kind: "deleted" | "removed";
      id: string;
      replies: PublishedCommentReply[];
    };

export type CommentReadClient = Pick<PrismaClient, "comment" | "post">;

const replySelection = {
  where: {
    status: ContentStatus.PUBLISHED,
  },
  select: {
    id: true,
    body: true,
    createdAt: true,
    updatedAt: true,
    authorId: true,
    author: { select: authorSelect },
  },
  orderBy: [
    { createdAt: "asc" as const },
    { id: "asc" as const },
  ],
};

const mapReply = (reply: {
  id: string;
  body: string;
  createdAt: Date;
  updatedAt?: Date;
  authorId: string;
  author: AuthorProfile;
}, viewerId: string | null): PublishedCommentReply => ({
  id: reply.id,
  body: reply.body,
  ...publicAuthor(reply.author),
  createdAt: reply.createdAt,
  ...(reply.updatedAt && { updatedAt: reply.updatedAt }),
  canManage: viewerId !== null && reply.authorId === viewerId,
});

export async function loadPublishedCommentThreadsForPost(
  client: CommentReadClient,
  postId: string,
  viewerId: string | null = null,
): Promise<CommunityCommentThread[] | null> {
  const post = await client.post.findFirst({
    where: {
      id: postId,
      status: ContentStatus.PUBLISHED,
    },
    select: { id: true },
  });

  if (!post) return null;

  const repliesForPost = {
    ...replySelection,
    where: {
      ...replySelection.where,
      postId,
    },
  };

  const [publishedParents, deletedParents] = await Promise.all([
    client.comment.findMany({
      where: {
        postId,
        parentId: null,
        status: ContentStatus.PUBLISHED,
      },
      select: {
        id: true,
        body: true,
        createdAt: true,
        updatedAt: true,
        authorId: true,
        author: { select: authorSelect },
        replies: repliesForPost,
      },
      orderBy: [
        { createdAt: "asc" },
        { id: "asc" },
      ],
    }),
    client.comment.findMany({
      where: {
        postId,
        parentId: null,
        OR: [{ status: ContentStatus.DELETED }, moderatedParent],
        replies: {
          some: {
            postId,
            status: ContentStatus.PUBLISHED,
          },
        },
      },
      select: {
        id: true,
        createdAt: true,
        status: true,
        replies: repliesForPost,
      },
      orderBy: [
        { createdAt: "asc" },
        { id: "asc" },
      ],
    }),
  ]);

  return [
    ...publishedParents.map((comment) => ({
      sortDate: comment.createdAt,
      sortId: comment.id,
      thread: {
        kind: "published" as const,
        id: comment.id,
        body: comment.body,
        ...publicAuthor(comment.author),
        createdAt: comment.createdAt,
        ...(comment.updatedAt && { updatedAt: comment.updatedAt }),
        canManage: viewerId !== null && comment.authorId === viewerId,
        replies: comment.replies.map((reply) => mapReply(reply, viewerId)),
      },
    })),
    ...deletedParents.map((comment) => ({
      sortDate: comment.createdAt,
      sortId: comment.id,
      thread: {
        kind: comment.status === "HIDDEN" ? "removed" as const : "deleted" as const,
        id: comment.id,
        replies: comment.replies.map((reply) => mapReply(reply, viewerId)),
      },
    })),
  ]
    .sort((left, right) => {
      const dateDifference = left.sortDate.getTime() - right.sortDate.getTime();
      return dateDifference || left.sortId.localeCompare(right.sortId);
    })
    .map(({ thread }) => thread);
}

export function getPublishedCommentThreadsForPost(postId: string, viewerId: string | null) {
  return loadPublishedCommentThreadsForPost(prisma, postId, viewerId);
}
