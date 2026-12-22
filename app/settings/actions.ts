"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { invalidatePublicCommunityCache } from "@/lib/community-cache";
import { saveSettings } from "@/lib/profile-settings";
import { prisma } from "@/lib/prisma";

export async function updateSettings(form: FormData) {
  try {
    const error = await saveSettings(prisma, requireUser, form);
    if (error) return error;
    if (form.get("section") === "profile") invalidatePublicCommunityCache();
    revalidatePath("/", "layout");
    return null;
  } catch {
    return "Unable to save. Check that you’re signed in and try again.";
  }
}
