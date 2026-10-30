import { ContentStatus, Prisma } from "@prisma/client";

import {
  normalizeCommentForDuplicateCheck,
  validateCommentFormData,
  type CommentFieldErrors,
} from "@/lib/community-comments/validation";

const FIFTEEN_SECONDS_MS = 15 * 1000;
const TEN_MINUTES_MS = 10 * 60 * 1000;
const ONE_HOUR_MS = 60 * 60 * 1000;
const ONE_DAY_MS = 24 * ONE_HOUR_MS;

export type CreateCommentState = {
  message: string | null;
  fieldErrors: CommentFieldErrors;
  completion?: {
    id: string;
    kind: "created" | "deleted" | "updated";
  };
};

export type CreateCommentResult =
  | { success: true; commentId: string }
  | { success: false; state: CreateCommentState };

export type ManageCommentState = CreateCommentState;

export type ManageCommentResult =
  | { success: true; commentId: string }
  | { success: false; state: ManageCommentState };

export type CommentMutationDependencies = {
  requireUser: () => Promise<{ id: string }>;
  now: () => Date;
  runTransaction: <T>(
    operation: (transaction: Prisma.TransactionClient) => Promise<T>,
  ) => Promise<T>;
  logError: (message: string, details: { name: string; code?: string }) => void;
};

export type CommentManagementDependencies = Pick<
  CommentMutationDependencies,
  "logError" | "requireUser" | "runTransaction"
>;

type SubmissionErrorCode = "account" | "duplicate" | "parent" | "post" | "rate-limit";

class CommentSubmissionError extends Error {
  constructor(readonly code: SubmissionErrorCode) {
    super(code);
    this.name = "CommentSubmissionError";
  }
}

const errorState = (
  message: string,
  fieldErrors: CommentFieldErrors = {},
): CreateCommentResult => ({
  success: false,
  state: { message, fieldErrors },
});

const safeErrorDetails = (error: unknown) => {
  if (!error || typeof error !== "object") return { name: "UnknownError" };

  const candidate = error as { name?: unknown; code?: unknown };

  return {
    name: typeof candidate.name === "string" ? candidate.name : "UnknownError",
    code: typeof candidate.code === "string" ? candidate.code : undefined,
  };
};

async function executeCreateComment(
  postId: string,
  parentId: string | null,
  formData: FormData,
  dependencies: CommentMutationDependencies,
): Promise<CreateCommentResult> {
  let userId: string;

  try {
    ({ id: userId } = await dependencies.requireUser());
  } catch {
    return errorState("Your account or session could not be verified. Please sign in again.");
  }

  const validation = validateCommentFormData(formData);

  if (!validation.success) {
    return errorState("Review the highlighted field and try again.", validation.fieldErrors);
  }

  const { body } = validation.data;
  const now = dependencies.now();

  try {
    const comment = await dependencies.runTransaction(async (transaction) => {
      const profile = await transaction.userProfile.findUnique({
        where: { id: userId },
        select: { id: true },
      });

      if (!profile) throw new CommentSubmissionError("account");

      const post = await transaction.post.findFirst({
        where: {
          id: postId,
          status: ContentStatus.PUBLISHED,
        },
        select: { id: true },
      });

      if (!post) throw new CommentSubmissionError("post");

      if (parentId) {
        const eligibleParents = await transaction.$queryRaw<Array<{ id: string }>>(Prisma.sql`
          SELECT "id"
          FROM "Comment"
          WHERE "id" = ${parentId}
            AND "postId" = ${postId}
            AND "parentId" IS NULL
            AND "status"::text = ${ContentStatus.PUBLISHED}
          FOR UPDATE
        `);

        if (eligibleParents.length !== 1) throw new CommentSubmissionError("parent");
      }

      const duplicateCandidates = await transaction.comment.findMany({
        where: {
          authorId: userId,
          postId,
          parentId,
          createdAt: { gte: new Date(now.getTime() - TEN_MINUTES_MS) },
        },
        select: { body: true },
      });
      const normalizedBody = normalizeCommentForDuplicateCheck(body);
      const isDuplicate = duplicateCandidates.some(
        (candidate) => normalizeCommentForDuplicateCheck(candidate.body) === normalizedBody,
      );

      if (isDuplicate) throw new CommentSubmissionError("duplicate");

      const [latestComment, commentsInLastHour, commentsInLastDay] = await Promise.all([
        transaction.comment.findFirst({
          where: { authorId: userId },
          select: { createdAt: true },
          orderBy: { createdAt: "desc" },
        }),
        transaction.comment.count({
          where: {
            authorId: userId,
            createdAt: { gte: new Date(now.getTime() - ONE_HOUR_MS) },
          },
        }),
        transaction.comment.count({
          where: {
            authorId: userId,
            createdAt: { gte: new Date(now.getTime() - ONE_DAY_MS) },
          },
        }),
      ]);

      if (
        (latestComment && latestComment.createdAt > new Date(now.getTime() - FIFTEEN_SECONDS_MS)) ||
        commentsInLastHour >= 20 ||
        commentsInLastDay >= 50
      ) {
        throw new CommentSubmissionError("rate-limit");
      }

      return transaction.comment.create({
        data: {
          body,
          authorId: userId,
          postId,
          parentId,
          status: ContentStatus.PUBLISHED,
        },
        select: { id: true },
      });
    });

    return { success: true, commentId: comment.id };
  } catch (error) {
    if (error instanceof CommentSubmissionError) {
      if (error.code === "account") {
        return errorState("Your account or session could not be verified. Please sign in again.");
      }

      if (error.code === "post") {
        return errorState("This post is no longer available for comments.");
      }

      if (error.code === "parent") {
        return errorState("This comment is no longer available for replies.");
      }

      if (error.code === "duplicate") {
        return errorState("You recently posted the same comment. Please review the existing conversation.");
      }

      return errorState("You are commenting too quickly. Please wait and try again later.");
    }

    const errorDetails = safeErrorDetails(error);

    if (errorDetails.code === "P2034") {
      return errorState("Another comment was processed at the same time. Please wait a moment and try again.");
    }

    dependencies.logError("Comment creation failed.", errorDetails);
    return errorState("We could not post this comment. Please wait a moment and try again.");
  }
}

export function executeCreateTopLevelComment(
  postId: string,
  formData: FormData,
  dependencies: CommentMutationDependencies,
) {
  return executeCreateComment(postId, null, formData, dependencies);
}

export function executeCreateReply(
  postId: string,
  parentId: string,
  formData: FormData,
  dependencies: CommentMutationDependencies,
) {
  return executeCreateComment(postId, parentId, formData, dependencies);
}

type ManagementErrorCode = "account" | "unavailable";

class CommentManagementError extends Error {
  constructor(readonly code: ManagementErrorCode) {
    super(code);
    this.name = "CommentManagementError";
  }
}

const managementErrorState = (
  message: string,
  fieldErrors: CommentFieldErrors = {},
): ManageCommentResult => ({
  success: false,
  state: { message, fieldErrors },
});

async function executeCommentManagement(
  postId: string,
  commentId: string,
  userId: string,
  body: string | undefined,
  dependencies: CommentManagementDependencies,
): Promise<ManageCommentResult> {
  try {
    await dependencies.runTransaction(async (transaction) => {
      const profile = await transaction.userProfile.findUnique({
        where: { id: userId },
        select: { id: true },
      });

      if (!profile) throw new CommentManagementError("account");

      const mutation = await transaction.comment.updateMany({
        where: {
          id: commentId,
          postId,
          authorId: userId,
          status: ContentStatus.PUBLISHED,
          post: {
            status: ContentStatus.PUBLISHED,
          },
        },
        data: body === undefined
          ? { status: ContentStatus.DELETED }
          : { body },
      });

      if (mutation.count !== 1) throw new CommentManagementError("unavailable");
    });

    return { success: true, commentId };
  } catch (error) {
    if (error instanceof CommentManagementError) {
      if (error.code === "account") {
        return managementErrorState("Your account or session could not be verified. Please sign in again.");
      }

      return managementErrorState("This comment is no longer available to manage.");
    }

    const errorDetails = safeErrorDetails(error);

    if (errorDetails.code === "P2034") {
      return managementErrorState("This comment changed at the same time. Please refresh and try again.");
    }

    dependencies.logError("Comment management failed.", errorDetails);
    return managementErrorState("We could not update this comment. Please wait a moment and try again.");
  }
}

export async function executeEditComment(
  postId: string,
  commentId: string,
  formData: FormData,
  dependencies: CommentManagementDependencies,
): Promise<ManageCommentResult> {
  let userId: string;

  try {
    ({ id: userId } = await dependencies.requireUser());
  } catch {
    return managementErrorState("Your account or session could not be verified. Please sign in again.");
  }

  const validation = validateCommentFormData(formData);

  if (!validation.success) {
    return managementErrorState(
      "Review the highlighted field and try again.",
      validation.fieldErrors,
    );
  }

  return executeCommentManagement(postId, commentId, userId, validation.data.body, dependencies);
}

export async function executeDeleteComment(
  postId: string,
  commentId: string,
  dependencies: CommentManagementDependencies,
) {
  let userId: string;

  try {
    ({ id: userId } = await dependencies.requireUser());
  } catch {
    return managementErrorState("Your account or session could not be verified. Please sign in again.");
  }

  return executeCommentManagement(postId, commentId, userId, undefined, dependencies);
}
