import { authorSelect, publicAuthor } from "./identity";
import { ContentStatus, type PrismaClient } from "@prisma/client";

import { commentDeepLink } from "@/lib/community-comments/links";
import { encodeCommunityCursor, type CommunityCursor } from "./community-data";

export const ACTIVITY_PAGE_SIZE = 20;
type ActivityContext = {
  ship: {
    name: string;
    slug: string;
  } | null;
  site: {
    name: string;
    slug: string;
  } | null;
};

export type MyCommentActivity = ActivityContext & {
  kind: "comment" | "reply";
  id: string;
  excerpt: string;
  createdAt: Date;
  parentDeleted: boolean;
  post: {
    id: string;
    title: string;
  };
  conversationHref: string;
};

export type ResponseToMeActivity = ActivityContext & {
  kind: "reply-to-comment" | "comment-on-post" | "reply-to-deleted-comment";
  id: string;
  label: "Reply to your comment" | "Comment on your post" | "Reply in a deleted-comment thread";
  excerpt: string;
  createdAt: Date;
  authorName: string;
  authorUsername: string | null;
  avatarUrl: string | null;
  post: {
    id: string;
    title: string;
  };
  conversationHref: string;
};

export type ActivityPage<T> = {
  items: T[];
  nextCursor: string | null;
};

export type AccountActivityReadClient = Pick<PrismaClient, "comment">;

const excerptText = (value: string, maxLength = 180) => {
  const normalized = value.replace(/\s+/g, " ").trim();

  if (normalized.length <= maxLength) return normalized;

  return `${normalized.slice(0, maxLength).trimEnd()}...`;
};

const cursorWhere = (cursor: CommunityCursor) => ({
  OR: [
    { createdAt: { lt: cursor.createdAt } },
    {
      createdAt: cursor.createdAt,
      id: { lt: cursor.id },
    },
  ],
});

const buildActivityPage = <TRow extends { id: string; createdAt: Date }, TItem>(
  rows: TRow[],
  mapItem: (row: TRow) => TItem,
): ActivityPage<TItem> => {
  const hasNextPage = rows.length > ACTIVITY_PAGE_SIZE;
  const visibleRows = rows.slice(0, ACTIVITY_PAGE_SIZE);
  const lastVisibleRow = visibleRows.at(-1);

  return {
    items: visibleRows.map(mapItem),
    nextCursor: hasNextPage && lastVisibleRow
      ? encodeCommunityCursor(lastVisibleRow)
      : null,
  };
};

export async function loadMyComments(
  client: AccountActivityReadClient,
  viewerId: string,
  cursor: CommunityCursor | null,
): Promise<ActivityPage<MyCommentActivity>> {
  const visibilityWhere = {
    authorId: viewerId,
    status: ContentStatus.PUBLISHED,
    post: {
      status: ContentStatus.PUBLISHED,
    },
    OR: [
      { parentId: null },
      {
        parent: {
          is: {
            parentId: null,
            status: {
              in: [ContentStatus.PUBLISHED, ContentStatus.DELETED],
            },
          },
        },
      },
    ],
  };

  const rows = await client.comment.findMany({
    where: cursor
      ? {
          AND: [visibilityWhere, cursorWhere(cursor)],
        }
      : visibilityWhere,
    select: {
      id: true,
      body: true,
      createdAt: true,
      parentId: true,
      parent: {
        select: {
          status: true,
        },
      },
      post: {
        select: {
          id: true,
          title: true,
          ship: {
            select: {
              name: true,
              slug: true,
            },
          },
          site: {
            select: {
              name: true,
              slug: true,
            },
          },
        },
      },
    },
    orderBy: [
      { createdAt: "desc" },
      { id: "desc" },
    ],
    take: ACTIVITY_PAGE_SIZE + 1,
  });

  const page = buildActivityPage(rows, (row) => ({
    kind: row.parentId === null ? "comment" as const : "reply" as const,
    id: row.id,
    excerpt: excerptText(row.body),
    createdAt: row.createdAt,
    parentDeleted: row.parent?.status === ContentStatus.DELETED,
    post: {
      id: row.post.id,
      title: row.post.title,
    },
    ship: row.post.ship,
    site: row.post.site,
    conversationHref: commentDeepLink(row.post.id, row.id),
  }));

  return page;
}

export async function loadResponsesToMe(
  client: AccountActivityReadClient,
  viewerId: string,
  cursor: CommunityCursor | null,
): Promise<ActivityPage<ResponseToMeActivity>> {
  const visibilityWhere = {
    authorId: { not: viewerId },
    status: ContentStatus.PUBLISHED,
    post: {
      status: ContentStatus.PUBLISHED,
    },
    OR: [
      {
        parentId: null,
        post: {
          authorId: viewerId,
          status: ContentStatus.PUBLISHED,
        },
      },
      {
        parent: {
          is: {
            authorId: viewerId,
            parentId: null,
            status: {
              in: [ContentStatus.PUBLISHED, ContentStatus.DELETED],
            },
          },
        },
      },
    ],
  };

  const rows = await client.comment.findMany({
    where: cursor
      ? {
          AND: [visibilityWhere, cursorWhere(cursor)],
        }
      : visibilityWhere,
    select: {
      id: true,
      body: true,
      createdAt: true,
      parentId: true,
      author: { select: authorSelect },
      parent: {
        select: {
          status: true,
        },
      },
      post: {
        select: {
          id: true,
          title: true,
          ship: {
            select: {
              name: true,
              slug: true,
            },
          },
          site: {
            select: {
              name: true,
              slug: true,
            },
          },
        },
      },
    },
    orderBy: [
      { createdAt: "desc" },
      { id: "desc" },
    ],
    take: ACTIVITY_PAGE_SIZE + 1,
  });

  const seenResponseIds = new Set<string>();
  const uniqueRows = rows.filter((row) => {
    if (seenResponseIds.has(row.id)) return false;

    seenResponseIds.add(row.id);
    return true;
  });

  return buildActivityPage(uniqueRows, (row) => {
    const isReply = row.parentId !== null;
    const parentDeleted = row.parent?.status === ContentStatus.DELETED;
    const kind = !isReply
      ? "comment-on-post" as const
      : parentDeleted
        ? "reply-to-deleted-comment" as const
        : "reply-to-comment" as const;
    const label = kind === "comment-on-post"
      ? "Comment on your post" as const
      : kind === "reply-to-deleted-comment"
        ? "Reply in a deleted-comment thread" as const
        : "Reply to your comment" as const;

    return {
      kind,
      id: row.id,
      label,
      excerpt: excerptText(row.body),
      createdAt: row.createdAt,
      ...publicAuthor(row.author),
      post: {
        id: row.post.id,
        title: row.post.title,
      },
      ship: row.post.ship,
      site: row.post.site,
      conversationHref: commentDeepLink(row.post.id, row.id),
    };
  });
}
