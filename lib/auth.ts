import { cache } from "react";

import { prisma } from "@/lib/prisma";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export type Viewer = {
  id: string;
  displayName: string | null;
  avatarUrl: string | null;
  role: "USER" | "MODERATOR" | "ADMIN";
};

async function getVerifiedUserId() {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims.sub) return null;

  return data.claims.sub;
}

export const getViewer = cache(async (): Promise<Viewer | null> => {
  const userId = await getVerifiedUserId();

  if (!userId) return null;

  return prisma.userProfile.findUnique({
    where: { id: userId },
    select: {
      id: true,
      displayName: true,
      avatarUrl: true,
      role: true,
    },
  });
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
