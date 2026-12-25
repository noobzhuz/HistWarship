import { publicName, publicAvatar } from "./identity";
import { cache } from "react";

import { prisma } from "@/lib/prisma";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export type Viewer = {
  id: string;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  role: "USER" | "MODERATOR" | "ADMIN";
};

export async function getVerifiedUserId() {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims.sub) return null;

  return data.claims.sub;
}

export const getViewer = cache(async (): Promise<Viewer | null> => {
  const userId = await getVerifiedUserId();

  if (!userId) return null;

  const viewer = await prisma.userProfile.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarUrl: true,
      role: true,
    },
  });
  if (!viewer) return null;
  return {
    ...viewer,
    displayName: viewer.displayName ? publicName(viewer.displayName) : null,
    avatarUrl: publicAvatar(viewer.avatarUrl),
  };
});

export async function requireUser() {
  const userId = await getVerifiedUserId();

  if (!userId) {
    throw new Error("Authentication required.");
  }

  return { id: userId };
}

export function ensureUserProfile(userId: string) {
  return prisma.userProfile.upsert({
    where: { id: userId },
    update: {},
    create: { id: userId },
    select: {
      id: true,
      displayName: true,
      avatarUrl: true,
      role: true,
    },
  });
}
