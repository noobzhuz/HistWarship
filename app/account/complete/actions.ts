"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/auth";
import { invalidatePublicCommunityCache } from "@/lib/community-cache";
import { prisma } from "@/lib/prisma";
import { saveIdentity } from "@/lib/profile-data";

export async function submitIdentity(_previous: string, form: FormData): Promise<string> {
  try {
    const result = await saveIdentity(prisma, getViewer, form);
    if (result.error) return result.error;
  } catch {
    return "Unable to save. Check that you’re signed in and try again.";
  }
  invalidatePublicCommunityCache();
  revalidatePath("/", "layout");
  redirect("/community");
}
