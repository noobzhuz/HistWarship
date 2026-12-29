export const HIDDEN_DEMO_COMMUNITY_POST_SLUGS = [
  "demo-uss-salem-first-visit-discussion",
  "demo-battleship-cove-family-visit",
  "demo-hms-belfast-short-trip-report",
] as const;

export const HIDDEN_DEMO_COMMUNITY_AUTHOR_IDS = [
  "00000000-0000-4000-8000-000000000001",
] as const;

// Seeded preview posts have stable slugs. Keep this exact so legitimate user
// content is never hidden because it happens to contain test-like wording.
export const publicCommunityPostVisibility: Prisma.PostWhereInput = {
  AND: [
    { authorId: { notIn: [...HIDDEN_DEMO_COMMUNITY_AUTHOR_IDS] } },
    {
      OR: [
        { slug: null },
        { slug: { notIn: [...HIDDEN_DEMO_COMMUNITY_POST_SLUGS] } },
      ],
    },
  ],
};
import type { Prisma } from "@prisma/client";

// Do not expose replies under unrelated legacy hidden comments.
export const moderatedParent: Prisma.CommentWhereInput = {
  status: "HIDDEN",
  moderationActions: { some: { action: "REMOVE" } },
};

export const visibleReplyParent: Prisma.CommentWhereInput = {
  parentId: null,
  OR: [{ status: { in: ["PUBLISHED", "DELETED"] } }, moderatedParent],
};

