import { publicName, publicAvatar } from "./identity";
import { ContentStatus, PostType } from "@prisma/client";
import type { PrismaClient } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { cache } from "react";

import {
  PUBLIC_COMMUNITY_CACHE_TAG,
  PUBLIC_COMMUNITY_REVALIDATE_SECONDS,
} from "@/lib/community-cache";
import type { CommunityFilters } from "@/lib/community-feed";
import { publicCommunityPostVisibility } from "@/lib/community-visibility";
import { prisma } from "@/lib/prisma";

export type CommunityPostCard = {
  editHref?: string;
  id: string;
  title: string;
  excerpt: string;
  typeLabel: string;
  authorName: string;
  avatarUrl: string | null;
  createdAt: string;
  commentCount: number;
  ship: { slug: string; name: string } | null;
  site: { slug: string; name: string } | null;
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

export type CommunityReadClient = Pick<PrismaClient, "post" | "ship" | "museumSite">;

const PUBLIC_COMMUNITY_POST_TYPES = [PostType.DISCUSSION, PostType.TRIP_REPORT] as const;
const communityEntitySlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const communityCursorIdPattern = /^[A-Za-z0-9_-]{1,64}$/;

export type CommunityPageData = {
  items: CommunityPostCard[];
  nextCursor: string | null;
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

const relatedCommunityWhere = (target: Pick<CommunityEntityTarget, "kind" | "id">) => ({
  status: ContentStatus.PUBLISHED,
  type: { in: [...PUBLIC_COMMUNITY_POST_TYPES] },
  ...publicCommunityPostVisibility,
  ...(target.kind === "ship"
    ? { shipId: target.id, siteId: null }
    : { siteId: target.id, shipId: null }),
});

function communityEntityScope({ ship, site }: CommunityFilters) {
  // A discussion has one direct target. With both filters, check the ship's home museum.
  if (ship && site) return { ship: { is: { slug: ship, site: { is: { slug: site } } } }, siteId: null };
  if (ship) return { ship: { is: { slug: ship } }, siteId: null };
  if (site) return { site: { is: { slug: site } }, shipId: null };
  return {};
}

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
  authorName: publicName(post.author.displayName),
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
    where: {
      status: ContentStatus.PUBLISHED,
      type: { in: [...PUBLIC_COMMUNITY_POST_TYPES] },
      ...publicCommunityPostVisibility,
      ...communityEntityScope({ [target.kind]: target.slug }),
    },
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

export function parseCommunityFilters(query: Record<string, string | string[] | undefined>): CommunityFilters | null {
  const ship = parseCommunityEntityFilter({ ship: query.ship });
  const site = parseCommunityEntityFilter({ site: query.site });
  if (ship.kind === "invalid" || site.kind === "invalid") return null;
  if (query.type !== undefined && query.type !== "all" && query.type !== "discussion" && query.type !== "trip-report") return null;
  if (query.sort !== undefined && query.sort !== "latest" && query.sort !== "oldest") return null;

  return {
    ship: ship.kind === "valid" ? ship.filter.slug : undefined,
    site: site.kind === "valid" ? site.filter.slug : undefined,
    type: query.type === "all" ? undefined : query.type,
    sort: query.sort === "latest" ? undefined : query.sort,
  };
}

export async function loadCommunityPagePosts(
  client: Pick<PrismaClient, "post">,
  filters: CommunityFilters = {},
  cursor: CommunityCursor | null = null,
  profile?: { author: { username: string; postListPublic?: true }; limit: number; owner: boolean },
): Promise<CommunityPageData> {
  const { type, sort } = filters;
  const size = profile?.limit ?? FILTERED_COMMUNITY_PAGE_SIZE;
  const where = {
    ...communityEntityScope(filters),
    ...(profile && { author: profile.author }),
    status: ContentStatus.PUBLISHED,
    ...publicCommunityPostVisibility,
    type: type === "discussion" ? PostType.DISCUSSION
      : type === "trip-report" ? PostType.TRIP_REPORT
      : { in: [...PUBLIC_COMMUNITY_POST_TYPES] },
  };
  const direction = sort === "oldest" ? "asc" : "desc";
  const comparison = sort === "oldest" ? "gt" : "lt";
  const entity = { slug: true, name: true };
  const posts = await client.post.findMany({
    where: cursor ? {
      AND: [where, {
        OR: [
          { createdAt: { [comparison]: cursor.createdAt } },
          { createdAt: cursor.createdAt, id: { [comparison]: cursor.id } },
        ],
      }],
    } : where,
    select: {
      ...relatedCommunityPostSelect,
      author: { select: { displayName: true, avatarUrl: true } },
      ship: { select: { ...entity, site: { select: entity } } },
      site: { select: entity },
      _count: { select: { comments: { where: { status: ContentStatus.PUBLISHED } } } },
    },
    orderBy: [{ createdAt: direction }, { id: direction }],
    take: size + 1,
  });
  const visible = posts.slice(0, size);
  const last = visible.at(-1);
  return {
    items: visible.map((post) => ({
      id: post.id,
      title: post.title,
      ...(profile?.owner && post.type === PostType.DISCUSSION && { editHref: `/community/posts/${post.id}/edit` }),
      excerpt: excerptText(post.body, 300),
      typeLabel: postTypeLabels[post.type],
      authorName: publicName(post.author.displayName),
      avatarUrl: publicAvatar(post.author.avatarUrl),
      createdAt: post.createdAt.toISOString(),
      commentCount: post._count.comments,
      ship: post.ship && { name: post.ship.name, slug: post.ship.slug },
      site: post.site ?? post.ship?.site ?? null,
    })),
    nextCursor: posts.length > visible.length && last ? encodeCommunityCursor(last) : null,
  };
}

const getCachedCommunityPagePosts = unstable_cache(
  () => loadCommunityPagePosts(prisma),
  ["public-community-page-v2", "safe-byline-v1"],
  {
    revalidate: PUBLIC_COMMUNITY_REVALIDATE_SECONDS,
    tags: [PUBLIC_COMMUNITY_CACHE_TAG],
  },
);

export function getCommunityPagePosts(filters: CommunityFilters, cursor: CommunityCursor | null) {
  // Keep arbitrary combinations and pagination out of the shared cache.
  return cursor || filters.ship || filters.site || filters.type || filters.sort
    ? loadCommunityPagePosts(prisma, filters, cursor)
    : getCachedCommunityPagePosts();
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
      authorName: publicName(post.author.displayName),
      createdAt: post.createdAt,
      tags: post.tags,
      ship: post.ship,
      site: post.site,
    };
  },
);
