"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { invalidatePublicCommunityCache } from "@/lib/community-cache";
import { moderate, type ModerationRequest } from "@/lib/moderation";
import { prisma } from "@/lib/prisma";

export async function moderateContent(input: ModerationRequest) {
  try {
    await moderate(prisma, requireUser, input);
  } catch {
    return "Unable to moderate this content. Refresh and check your access or try again.";
  }
  invalidatePublicCommunityCache();
  revalidatePath("/");
  revalidatePath("/community");
  revalidatePath(`/community/posts/${input.postId}`);
  if (input.commentId === null) {
    redirect(input.action === "REMOVE" ? "/community?removed=1" : `/community/posts/${input.postId}`);
  }
  return null;
}
