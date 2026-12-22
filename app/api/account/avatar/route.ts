import "server-only";
import { getViewer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invalidatePublicCommunityCache } from "@/lib/community-cache";
import { avatarRequest } from "@/lib/avatars/request";
import { publisher } from "@/lib/avatars/storage";

export const runtime = "nodejs";

export function PUT(request: Request) {
  return avatarRequest(request, {
    db: prisma, viewer: getViewer, storage: publisher, invalidate: invalidatePublicCommunityCache,
  });
}

export const DELETE = PUT;
