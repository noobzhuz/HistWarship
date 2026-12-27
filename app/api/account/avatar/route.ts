import "server-only";
import { getViewer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invalidatePublicCommunityCache } from "@/lib/community-cache";
import { avatarRequest } from "@/lib/avatars/request";
import { checkAvatarTarget, publisher } from "@/lib/avatars/storage";

export const runtime = "nodejs";

export function PUT(request: Request) {
  // Reject a mixed deployment before either Auth or Prisma sees a request.
  try { checkAvatarTarget(); }
  catch {
    return Response.json({ error: "Avatar storage is unavailable." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }
  return avatarRequest(request, {
    db: prisma, viewer: getViewer, storage: publisher, invalidate: invalidatePublicCommunityCache,
  });
}

export const DELETE = PUT;
