import { ContentStatus, PostType } from "@prisma/client";
import type { PrismaClient, ShipType } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { cache } from "react";

import {
  PUBLIC_COMMUNITY_CACHE_TAG,
  PUBLIC_COMMUNITY_REVALIDATE_SECONDS,
} from "@/lib/community-cache";
import { publicCommunityPostVisibility } from "@/lib/community-visibility";
import { prisma } from "@/lib/prisma";

export type CommunityPostCard = {
  id: string;
  title: string;
  excerpt: string;
  type: PostType;
  typeLabel: string;
  authorName: string;
  targetKind: "Ship" | "Museum site" | "General";
  targetLabel: string;
  targetHref: string | null;
  contextLabel: string | null;
  createdAtLabel: string;
  tags: Array<{
    slug: string;
    name: string;
  }>;
};

export const RELATED_COMMUNITY_PREVIEW_LIMIT = 3;
export const FILTERED_COMMUNITY_PAGE_SIZE = 20;
export const MAX_COMMUNITY_CURSOR_LENGTH = 512;
export const MAX_COMMUNITY_ENTITY_SLUG_LENGTH = 120;

export type CommunityEntityKind = "ship" | "site";

export type CommunityEntityFilter = {
  kind: CommunityEntityKind;
  slug: string;
};

export type CommunityEntityTarget = {
  kind: CommunityEntityKind;
  id: string;
  slug: string;
  name: string;
  href: string;
};

export type RelatedCommunityPost = {
  id: string;
  title: string;
  excerpt: string;
  type: PostType;
  typeLabel: string;
  authorName: string;
  createdAt: Date;
  createdAtLabel: string;
  postHref: string;
};

export type CommunityCursor = {
  createdAt: Date;
  id: string;
};

export type CommunityFilterParseResult =
  | { kind: "none" }
  | { kind: "valid"; filter: CommunityEntityFilter }
  | { kind: "invalid" };

export type DiscussionCreationContext = {
  initialTarget: string;
  warning: string | null;
};

export type FilteredCommunityPage = {
  items: RelatedCommunityPost[];
  nextCursor: string | null;
};

export type CommunityReadClient = Pick<PrismaClient, "post" | "ship" | "museumSite">;

const PUBLIC_COMMUNITY_POST_TYPES = [PostType.DISCUSSION, PostType.TRIP_REPORT] as const;
const communityEntitySlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const communityCursorIdPattern = /^[A-Za-z0-9_-]{1,64}$/;

export type CommunityPageData = {
  discussions: CommunityPostCard[];
  tripReports: CommunityPostCard[];
};

export type CommunityPostTargetOptions = {
  ships: Array<{
    id: string;
    label: string;
  }>;
  sites: Array<{
    id: string;
    label: string;
  }>;
};

export type CommunityPostDetail = {
  id: string;
  authorId: string;
  title: string;
  body: string;
  type: PostType;
  authorName: string;
  createdAt: Date;
  tags: Array<{
    slug: string;
    name: string;
  }>;
  ship: {
    slug: string;
    name: string;
  } | null;
  site: {
    slug: string;
    name: string;
  } | null;
};

export type EditableCommunityDiscussion = {
  id: string;
  title: string;
  body: string;
  shipId: string | null;
  siteId: string | null;
};

const formatShipType = (type: ShipType) =>
  type
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());

const excerptText = (text: string, maxLength = 180) => {
  const normalizedText = text.replace(/\s+/g, " ").trim();

  if (normalizedText.length <= maxLength) return normalizedText;

  return `${normalizedText.slice(0, maxLength).trimEnd()}...`;
};

const dateFormatter = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const postTypeLabels: Record<PostType, string> = {
  DISCUSSION: "Discussion",
  ARTICLE: "Article",
  TRIP_REPORT: "Trip report",
};

const mapCommunityPost = (post: {
  id: string;
  title: string;
  body: string;
  type: PostType;
  createdAt: Date;
  author: { displayName: string | null };
  ship: {
    slug: string;
    name: string;
    type: ShipType;
    typeLabel: string | null;
    country: string | null;
  } | null;
  site: { slug: string; name: string; city: string | null; country: string } | null;
  tags: Array<{ slug: string; name: string }>;
}): CommunityPostCard => {
  const target = post.ship
    ? {
        kind: "Ship" as const,
        label: post.ship.name,
        href: `/ships/${post.ship.slug}`,
        context: [post.ship.typeLabel ?? formatShipType(post.ship.type), post.ship.country].filter(Boolean).join(" | "),
      }
    : post.site
      ? {
          kind: "Museum site" as const,
          label: post.site.name,
          href: `/sites/${post.site.slug}`,
          context: [post.site.city, post.site.country].filter(Boolean).join(" | "),
        }
      : {
          kind: "General" as const,
          label: "General discussion",
          href: null,
          context: null,
        };

  return {
    id: post.id,
    title: post.title,
    excerpt: excerptText(post.body),
    type: post.type,
    typeLabel: postTypeLabels[post.type],
    authorName: post.author.displayName ?? "Community contributor",
    targetKind: target.kind,
    targetLabel: target.label,
    targetHref: target.href,
    contextLabel: target.context || null,
    createdAtLabel: dateFormatter.format(post.createdAt),
    tags: post.tags,
  };
};

export async function loadCommunityPagePosts(
  client: Pick<PrismaClient, "post">,
): Promise<CommunityPageData> {
  const postSelect = {
    id: true,
    title: true,
    body: true,
    type: true,
    createdAt: true,
    author: {
      select: {
        displayName: true,
      },
    },
    ship: {
      select: {
        slug: true,
        name: true,
        type: true,
        typeLabel: true,
        country: true,
      },
    },
    site: {
      select: {
        slug: true,
        name: true,
        city: true,
        country: true,
      },
    },
    tags: {
      select: {
        slug: true,
        name: true,
      },
      orderBy: { name: "asc" as const },
    },
  };

  const posts = await client.post.findMany({
    where: {
      status: ContentStatus.PUBLISHED,
      type: {
        in: [PostType.DISCUSSION, PostType.TRIP_REPORT],
      },
      ...publicCommunityPostVisibility,
    },
    select: postSelect,
    orderBy: { createdAt: "desc" },
    take: 24,
  });

  return {
    discussions: posts.filter((post) => post.type === PostType.DISCUSSION).map(mapCommunityPost),
    tripReports: posts.filter((post) => post.type === PostType.TRIP_REPORT).map(mapCommunityPost),
  };
}

const getCachedCommunityPagePosts = unstable_cache(
  () => loadCommunityPagePosts(prisma),
  ["public-community-page-v1"],
  {
    revalidate: PUBLIC_COMMUNITY_REVALIDATE_SECONDS,
    tags: [PUBLIC_COMMUNITY_CACHE_TAG],
  },
);

export function getCommunityPagePosts(): Promise<CommunityPageData> {
  return getCachedCommunityPagePosts();
}

const relatedCommunityWhere = (target: Pick<CommunityEntityTarget, "kind" | "id">) => ({
  status: ContentStatus.PUBLISHED,
  type: { in: [...PUBLIC_COMMUNITY_POST_TYPES] },
  ...publicCommunityPostVisibility,
  ...(target.kind === "ship"
    ? { shipId: target.id, siteId: null }
    : { siteId: target.id, shipId: null }),
});

const relatedCommunitySlugWhere = (target: Pick<CommunityEntityTarget, "kind" | "slug">) => ({
  status: ContentStatus.PUBLISHED,
  type: { in: [...PUBLIC_COMMUNITY_POST_TYPES] },
  ...publicCommunityPostVisibility,
  ...(target.kind === "ship"
    ? { ship: { is: { slug: target.slug } }, siteId: null }
    : { site: { is: { slug: target.slug } }, shipId: null }),
});

const relatedCommunityPostSelect = {
  id: true,
  title: true,
  body: true,
  type: true,
  createdAt: true,
  author: {
    select: {
      displayName: true,
    },
  },
};

const mapRelatedCommunityPost = (post: {
  id: string;
  title: string;
  body: string;
  type: PostType;
  createdAt: Date;
  author: { displayName: string | null };
}): RelatedCommunityPost => ({
  id: post.id,
  title: post.title,
  excerpt: excerptText(post.body),
  type: post.type,
  typeLabel: postTypeLabels[post.type],
  authorName: post.author.displayName?.trim() || "Community contributor",
  createdAt: post.createdAt,
  createdAtLabel: dateFormatter.format(post.createdAt),
  postHref: `/community/posts/${post.id}`,
});

export async function loadRelatedCommunityPreview(
  client: Pick<PrismaClient, "post">,
  target: Pick<CommunityEntityTarget, "kind" | "id">,
): Promise<RelatedCommunityPost[]> {
  const posts = await client.post.findMany({
    where: relatedCommunityWhere(target),
    select: relatedCommunityPostSelect,
    orderBy: [
      { createdAt: "desc" },
      { id: "desc" },
    ],
    take: RELATED_COMMUNITY_PREVIEW_LIMIT,
  });

  return posts.map(mapRelatedCommunityPost);
}

export function getRelatedCommunityPreview(
  target: Pick<CommunityEntityTarget, "kind" | "id">,
) {
  return loadRelatedCommunityPreview(prisma, target);
}

export async function loadRelatedCommunityPreviewBySlug(
  client: Pick<PrismaClient, "post">,
  target: Pick<CommunityEntityTarget, "kind" | "slug">,
): Promise<RelatedCommunityPost[]> {
  const posts = await client.post.findMany({
    where: relatedCommunitySlugWhere(target),
    select: relatedCommunityPostSelect,
    orderBy: [
      { createdAt: "desc" },
      { id: "desc" },
    ],
    take: RELATED_COMMUNITY_PREVIEW_LIMIT,
  });

  return posts.map(mapRelatedCommunityPost);
}

export function getRelatedCommunityPreviewBySlug(
  target: Pick<CommunityEntityTarget, "kind" | "slug">,
) {
  return loadRelatedCommunityPreviewBySlug(prisma, target);
}

export function parseCommunityEntityFilter(searchParams: {
  ship?: string | string[];
  site?: string | string[];
}): CommunityFilterParseResult {
  const hasShip = searchParams.ship !== undefined;
  const hasSite = searchParams.site !== undefined;

  if (!hasShip && !hasSite) return { kind: "none" };
  if (hasShip && hasSite) return { kind: "invalid" };

  const kind = hasShip ? "ship" : "site";
  const value = kind === "ship" ? searchParams.ship : searchParams.site;

  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_COMMUNITY_ENTITY_SLUG_LENGTH ||
    !communityEntitySlugPattern.test(value)
  ) {
    return { kind: "invalid" };
  }

  return { kind: "valid", filter: { kind, slug: value } };
}

export async function resolveCommunityEntityTarget(
  client: Pick<PrismaClient, "ship" | "museumSite">,
  filter: CommunityEntityFilter,
): Promise<CommunityEntityTarget | null> {
  if (filter.kind === "ship") {
    const ship = await client.ship.findUnique({
      where: { slug: filter.slug },
      select: { id: true, slug: true, name: true },
    });

    return ship
      ? { kind: "ship", ...ship, href: `/ships/${ship.slug}` }
      : null;
  }

  const site = await client.museumSite.findUnique({
    where: { slug: filter.slug },
    select: { id: true, slug: true, name: true },
  });

  return site
    ? { kind: "site", ...site, href: `/sites/${site.slug}` }
    : null;
}

export function getCommunityEntityTarget(filter: CommunityEntityFilter) {
  return resolveCommunityEntityTarget(prisma, filter);
}

export async function resolveDiscussionCreationContext(
  client: Pick<PrismaClient, "ship" | "museumSite">,
  searchParams: {
    ship?: string | string[];
    site?: string | string[];
  },
): Promise<DiscussionCreationContext> {
  const parsedFilter = parseCommunityEntityFilter(searchParams);

  if (parsedFilter.kind === "none") {
    return { initialTarget: "", warning: null };
  }

  if (parsedFilter.kind === "invalid") {
    return {
      initialTarget: "",
      warning: "We could not use that related ship or museum site. Choose a target below or continue with a general discussion.",
    };
  }

  const target = await resolveCommunityEntityTarget(client, parsedFilter.filter);

  if (!target) {
    return {
      initialTarget: "",
      warning: "The requested related ship or museum site is no longer available. Choose another target or continue with a general discussion.",
    };
  }

  return {
    initialTarget: `${target.kind}:${target.id}`,
    warning: null,
  };
}

export function getDiscussionCreationContext(searchParams: {
  ship?: string | string[];
  site?: string | string[];
}) {
  return resolveDiscussionCreationContext(prisma, searchParams);
}

export function encodeCommunityCursor(cursor: CommunityCursor) {
  return Buffer.from(JSON.stringify({
    createdAt: cursor.createdAt.toISOString(),
    id: cursor.id,
  })).toString("base64url");
}

export function parseCommunityCursor(
  value: string | string[] | undefined,
): CommunityCursor | null {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_COMMUNITY_CURSOR_LENGTH
  ) {
    return null;
  }

  try {
    const decoded = Buffer.from(value, "base64url").toString("utf8");
    const parsed = JSON.parse(decoded) as { createdAt?: unknown; id?: unknown };

    if (typeof parsed.createdAt !== "string" || typeof parsed.id !== "string") return null;
    if (!communityCursorIdPattern.test(parsed.id)) return null;

    const createdAt = new Date(parsed.createdAt);

    if (Number.isNaN(createdAt.getTime()) || createdAt.toISOString() !== parsed.createdAt) {
      return null;
    }

    return { createdAt, id: parsed.id };
  } catch {
    return null;
  }
}

export async function loadFilteredCommunityPosts(
  client: Pick<PrismaClient, "post">,
  target: CommunityEntityTarget,
  cursor: CommunityCursor | null,
): Promise<FilteredCommunityPage> {
  const scopeWhere = relatedCommunityWhere(target);
  const cursorWhere = cursor
    ? {
        OR: [
          { createdAt: { lt: cursor.createdAt } },
          { createdAt: cursor.createdAt, id: { lt: cursor.id } },
        ],
      }
    : null;
  const posts = await client.post.findMany({
    where: cursorWhere ? { AND: [scopeWhere, cursorWhere] } : scopeWhere,
    select: relatedCommunityPostSelect,
    orderBy: [
      { createdAt: "desc" },
      { id: "desc" },
    ],
    take: FILTERED_COMMUNITY_PAGE_SIZE + 1,
  });
  const hasNextPage = posts.length > FILTERED_COMMUNITY_PAGE_SIZE;
  const visiblePosts = posts.slice(0, FILTERED_COMMUNITY_PAGE_SIZE);
  const lastVisiblePost = visiblePosts.at(-1);

  return {
    items: visiblePosts.map(mapRelatedCommunityPost),
    nextCursor: hasNextPage && lastVisiblePost
      ? encodeCommunityCursor(lastVisiblePost)
      : null,
  };
}

export function getFilteredCommunityPosts(
  target: CommunityEntityTarget,
  cursor: CommunityCursor | null,
) {
  return loadFilteredCommunityPosts(prisma, target, cursor);
}

export function buildFilteredCommunityHref(
  target: Pick<CommunityEntityTarget, "kind" | "slug">,
  cursor?: string | null,
) {
  const searchParams = new URLSearchParams({ [target.kind]: target.slug });

  if (cursor) searchParams.set("cursor", cursor);

  return `/community?${searchParams.toString()}`;
}

export function buildCreateDiscussionHref(
  target: Pick<CommunityEntityTarget, "kind" | "slug">,
) {
  const searchParams = new URLSearchParams({ [target.kind]: target.slug });

  return `/community/posts/new?${searchParams.toString()}`;
}

export async function getCommunityPostTargetOptions(): Promise<CommunityPostTargetOptions> {
  const [ships, sites] = await Promise.all([
    prisma.ship.findMany({
      select: {
        id: true,
        name: true,
        site: {
          select: {
            name: true,
          },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.museumSite.findMany({
      select: {
        id: true,
        name: true,
        city: true,
        country: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  return {
    ships: ships.map((ship) => ({
      id: ship.id,
      label: `${ship.name} — ${ship.site.name}`,
    })),
    sites: sites.map((site) => ({
      id: site.id,
      label: `${site.name} — ${[site.city, site.country].filter(Boolean).join(", ")}`,
    })),
  };
}

export async function getOwnedPublishedDiscussionForEdit(
  id: string,
  authorId: string,
): Promise<EditableCommunityDiscussion | null> {
  return prisma.post.findFirst({
    where: {
      id,
      authorId,
      type: PostType.DISCUSSION,
      status: ContentStatus.PUBLISHED,
    },
    select: {
      id: true,
      title: true,
      body: true,
      shipId: true,
      siteId: true,
    },
  });
}

export const getPublishedCommunityPostById = cache(
  async (id: string): Promise<CommunityPostDetail | null> => {
    const post = await prisma.post.findFirst({
      where: {
        id,
        status: ContentStatus.PUBLISHED,
        ...publicCommunityPostVisibility,
      },
      select: {
        id: true,
        authorId: true,
        title: true,
        body: true,
        type: true,
        createdAt: true,
        author: {
          select: {
            displayName: true,
          },
        },
        tags: {
          select: {
            slug: true,
            name: true,
          },
          orderBy: { name: "asc" },
        },
        ship: {
          select: {
            slug: true,
            name: true,
          },
        },
        site: {
          select: {
            slug: true,
            name: true,
          },
        },
      },
    });

    if (!post) return null;

    return {
      id: post.id,
      authorId: post.authorId,
      title: post.title,
      body: post.body,
      type: post.type,
      authorName: post.author.displayName?.trim() || "Community contributor",
      createdAt: post.createdAt,
      tags: post.tags,
      ship: post.ship,
      site: post.site,
    };
  },
);
