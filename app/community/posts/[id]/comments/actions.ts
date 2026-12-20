"use server";

import { Prisma } from "@prisma/client";

import { requireUser } from "@/lib/auth";
import { invalidatePublicCommunityCache } from "@/lib/community-cache";
import {
  executeCreateReply,
  executeCreateTopLevelComment,
  executeDeleteComment,
  executeEditComment,
  type CommentMutationDependencies,
  type CreateCommentState,
  type ManageCommentState,
} from "@/lib/community-comments/mutations";
import { prisma } from "@/lib/prisma";

const dependencies: CommentMutationDependencies = {
  requireUser,
  now: () => new Date(),
  runTransaction: (operation) =>
    prisma.$transaction(operation, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    }),
  logError: (message, details) => console.error(message, details),
};

const completedState = (
  kind: NonNullable<CreateCommentState["completion"]>["kind"],
): CreateCommentState => ({
  message: null,
  fieldErrors: {},
  completion: {
    id: crypto.randomUUID(),
    kind,
  },
});

export async function createTopLevelComment(
  postId: string,
  previousState: CreateCommentState,
  formData: FormData,
): Promise<CreateCommentState> {
  void previousState;

  const result = await executeCreateTopLevelComment(postId, formData, dependencies);

  if (!result.success) return result.state;

  invalidatePublicCommunityCache();
  return completedState("created");
}

export async function createReply(
  postId: string,
  parentId: string,
  previousState: CreateCommentState,
  formData: FormData,
): Promise<CreateCommentState> {
  void previousState;

  const result = await executeCreateReply(postId, parentId, formData, dependencies);

  if (!result.success) return result.state;

  invalidatePublicCommunityCache();
  return completedState("created");
}

export async function editComment(
  postId: string,
  commentId: string,
  previousState: ManageCommentState,
  formData: FormData,
): Promise<ManageCommentState> {
  void previousState;

  const result = await executeEditComment(postId, commentId, formData, dependencies);

  if (!result.success) return result.state;

  return completedState("updated");
}

export async function deleteComment(
  postId: string,
  commentId: string,
  previousState: ManageCommentState,
  formData: FormData,
): Promise<ManageCommentState> {
  void previousState;
  void formData;

  const result = await executeDeleteComment(postId, commentId, dependencies);

  if (!result.success) return result.state;

  invalidatePublicCommunityCache();
  return completedState("deleted");
}
