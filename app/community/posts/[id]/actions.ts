"use server";

import { ContentStatus, PostType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { invalidatePublicCommunityCache } from "@/lib/community-cache";
import {
  validateDiscussionFormData,
  type DiscussionFieldErrors,
} from "@/lib/community-post-validation";
import { prisma } from "@/lib/prisma";

export type UpdateDiscussionState = {
  message: string | null;
  fieldErrors: DiscussionFieldErrors;
};

export type DeleteDiscussionState = {
  message: string | null;
};

type ManagementErrorCode = "account" | "target" | "unavailable";

class ManagementError extends Error {
  constructor(readonly code: ManagementErrorCode) {
    super(code);
    this.name = "ManagementError";
  }
}

const manageableDiscussionWhere = (postId: string, userId: string) => ({
  id: postId,
  authorId: userId,
  type: PostType.DISCUSSION,
  status: ContentStatus.PUBLISHED,
});

const updateErrorState = (
  message: string,
  fieldErrors: DiscussionFieldErrors = {},
): UpdateDiscussionState => ({
  message,
  fieldErrors,
});

const safeErrorDetails = (error: unknown) => {
  if (!error || typeof error !== "object") return { name: "UnknownError" };

  const candidate = error as { name?: unknown; code?: unknown };

  return {
    name: typeof candidate.name === "string" ? candidate.name : "UnknownError",
    code: typeof candidate.code === "string" ? candidate.code : undefined,
  };
};

const revalidateDiscussionPaths = (postId: string) => {
  invalidatePublicCommunityCache();
  revalidatePath("/");
  revalidatePath("/community");
  revalidatePath(`/community/posts/${postId}`);
};

export async function updateDiscussion(
  postId: string,
  previousState: UpdateDiscussionState,
  formData: FormData,
): Promise<UpdateDiscussionState> {
  void previousState;

  let userId: string;

  try {
    ({ id: userId } = await requireUser());
  } catch {
    return updateErrorState("Your account or session could not be verified. Please sign in again.");
  }

  const validation = validateDiscussionFormData(formData);

  if (!validation.success) {
    return updateErrorState("Review the highlighted fields and try again.", validation.fieldErrors);
  }

  const { title, body, target } = validation.data;

  try {
    await prisma.$transaction(async (transaction) => {
      const profile = await transaction.userProfile.findUnique({
        where: { id: userId },
        select: { id: true },
      });

      if (!profile) throw new ManagementError("account");

      const manageablePost = await transaction.post.findFirst({
        where: manageableDiscussionWhere(postId, userId),
        select: { id: true },
      });

      if (!manageablePost) throw new ManagementError("unavailable");

      let shipId: string | null = null;
      let siteId: string | null = null;

      if (target?.kind === "ship") {
        const ship = await transaction.ship.findUnique({
          where: { id: target.id },
          select: { id: true },
        });

        if (!ship) throw new ManagementError("target");
        shipId = ship.id;
      } else if (target?.kind === "site") {
        const site = await transaction.museumSite.findUnique({
          where: { id: target.id },
          select: { id: true },
        });

        if (!site) throw new ManagementError("target");
        siteId = site.id;
      }

      const result = await transaction.post.updateMany({
        where: manageableDiscussionWhere(postId, userId),
        data: {
          title,
          body,
          shipId,
          siteId,
        },
      });

      if (result.count !== 1) throw new ManagementError("unavailable");
    });
  } catch (error) {
    if (error instanceof ManagementError) {
      if (error.code === "account") {
        return updateErrorState("Your account or session could not be verified. Please sign in again.");
      }

      if (error.code === "target") {
        return updateErrorState(
          "The selected related place is no longer available.",
          { target: "Choose another ship, museum site, or general discussion." },
        );
      }

      return updateErrorState("This discussion is no longer available to edit, or you do not have permission.");
    }

    console.error("Discussion update failed.", safeErrorDetails(error));
    return updateErrorState("We could not update this discussion. Please wait a moment and try again.");
  }

  revalidateDiscussionPaths(postId);
  redirect(`/community/posts/${postId}?updated=1`);
}

export async function deleteDiscussion(
  postId: string,
  previousState: DeleteDiscussionState,
  formData: FormData,
): Promise<DeleteDiscussionState> {
  void previousState;
  void formData;

  let userId: string;

  try {
    ({ id: userId } = await requireUser());
  } catch {
    return { message: "Your account or session could not be verified. Please sign in again." };
  }

  try {
    await prisma.$transaction(async (transaction) => {
      const profile = await transaction.userProfile.findUnique({
        where: { id: userId },
        select: { id: true },
      });

      if (!profile) throw new ManagementError("account");

      const result = await transaction.post.updateMany({
        where: manageableDiscussionWhere(postId, userId),
        data: { status: ContentStatus.DELETED },
      });

      if (result.count !== 1) throw new ManagementError("unavailable");
    });
  } catch (error) {
    if (error instanceof ManagementError) {
      if (error.code === "account") {
        return { message: "Your account or session could not be verified. Please sign in again." };
      }

      return { message: "This discussion is no longer available to delete, or you do not have permission." };
    }

    console.error("Discussion deletion failed.", safeErrorDetails(error));
    return { message: "We could not delete this discussion. Please wait a moment and try again." };
  }

  revalidateDiscussionPaths(postId);
  redirect("/community?deleted=1");
}
