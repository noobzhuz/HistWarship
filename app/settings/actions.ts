"use server";

import { revalidatePath } from "next/cache";
import { submit } from "@/lib/collections/write";
import { CollectionError, settings, type Settings } from "@/lib/collections/rules";
import { getViewer, requireUser } from "@/lib/auth";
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

export async function updateCollectionPrivacy(expected: string, draft: Settings) {
  try {
    const viewer = await getViewer();
    if (!viewer?.username) return "Sign in and complete your profile before saving.";
    const preferences = settings(draft);
    if (!preferences.visitedPublic) {
      // Keep the stored child preferences even for a forged or stale disabled field.
      // The revision claim in submit rejects any concurrent change after this read.
      const stored = await prisma.personalCollection.findUnique({
        where: { ownerId: viewer.id }, select: { visitDatesPublic: true, visitHistoryPublic: true },
      });
      preferences.visitDatesPublic = stored?.visitDatesPublic ?? false;
      preferences.visitHistoryPublic = stored?.visitHistoryPublic ?? false;
    }
    await submit(prisma, async () => viewer, expected, { type: "privacy", settings: preferences });
    revalidatePath("/settings/privacy");
    revalidatePath("/u/" + viewer.username);
    return null;
  } catch (error) {
    if (error instanceof CollectionError && error.code === "stale") {
      return "Your collection changed. Reload this page and review your preferences before saving.";
    }
    return "Unable to save collection privacy. Check your connection and try again.";
  }
}
