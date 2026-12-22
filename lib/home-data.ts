import { authorSelect, publicAuthor, type AuthorProfile } from "./identity";
import { ContentStatus, PostType } from "@prisma/client";
import type { PrismaClient, ShipType } from "@prisma/client";
import { unstable_cache } from "next/cache";

import {
  PUBLIC_COMMUNITY_CACHE_TAG,
  PUBLIC_COMMUNITY_REVALIDATE_SECONDS,
} from "@/lib/community-cache";
import { selectRandomDiscoveryShips } from "@/lib/discovery-shuffle";
import { publicCommunityPostVisibility } from "@/lib/community-visibility";
import { prisma } from "@/lib/prisma";

export type DiscoveryShip = {
  id: string;
  slug: string;
  name: string;
  shipClass: string | null;
  type: string;
  launchedYear: number | null;
  image: string;
  siteSlug: string;
  siteName: string;
  teaser: string | null;
};

export type CommunityPreviewPost = {
  id: string;
  title: string;
  excerpt: string;
  authorName: string;
  authorUsername: string | null;
  avatarUrl: string | null;
  targetLabel: string;
  targetHref: string | null;
  tags: Array<{
    slug: string;
    name: string;
  }>;
};

export type CommunityPreviewData = {
  discussions: CommunityPreviewPost[];
  tripReports: CommunityPreviewPost[];
};

export const DISCOVERY_CATALOG_REVALIDATE_SECONDS = 15 * 60;

const formatShipType = (type: ShipType) =>
  type
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());

const excerptText = (text: string, maxLength = 150) => {
  if (text.length <= maxLength) return text;

  return `${text.slice(0, maxLength).trimEnd()}...`;
};

const cleanOptionalText = (text: string | null) => {
  const cleanedText = text?.trim().replace(/\s+/g, " ");

  return cleanedText || null;
};

const mapCommunityPost = (post: {
  id: string;
  title: string;
  body: string;
  author: AuthorProfile;
  ship: { slug: string; name: string } | null;
  site: { slug: string; name: string } | null;
  tags: Array<{ slug: string; name: string }>;
}): CommunityPreviewPost => {
  const target = post.ship
    ? { label: post.ship.name, href: `/ships/${post.ship.slug}` }
    : post.site
      ? { label: post.site.name, href: `/sites/${post.site.slug}` }
      : { label: "General discussion", href: null };

  return {
    id: post.id,
    title: post.title,
    excerpt: excerptText(post.body),
    ...publicAuthor(post.author),
    targetLabel: target.label,
    targetHref: target.href,
    tags: post.tags,
  };
};

const getDiscoveryShipCandidates = unstable_cache(async (): Promise<DiscoveryShip[]> => {
  const ships = await prisma.ship.findMany({
    select: {
      id: true,
      slug: true,
      name: true,
      shipClass: true,
      type: true,
      typeLabel: true,
      launchedYear: true,
      heroImageUrl: true,
      whyVisit: true,
      summary: true,
      site: {
        select: {
          slug: true,
          name: true,
        },
      },
    },
    orderBy: { slug: "asc" },
  });

  return ships.map((ship) => ({
    id: ship.id,
    slug: ship.slug,
    name: ship.name,
    shipClass: cleanOptionalText(ship.shipClass),
    type: cleanOptionalText(ship.typeLabel) ?? formatShipType(ship.type),
    launchedYear: ship.launchedYear,
    image: ship.heroImageUrl ?? "/placeholder-ship.svg",
    siteSlug: ship.site.slug,
    siteName: ship.site.name,
    teaser: (() => {
      const teaser = cleanOptionalText(ship.whyVisit) ?? cleanOptionalText(ship.summary);

      return teaser ? excerptText(teaser, 140) : null;
    })(),
  }));
}, ["public-discovery-catalog-v1"], { revalidate: DISCOVERY_CATALOG_REVALIDATE_SECONDS });

export async function getDiscoveryShips(): Promise<DiscoveryShip[]> {
  const candidates = await getDiscoveryShipCandidates();

  return selectRandomDiscoveryShips(candidates, candidates.length);
}

export async function loadCommunityPreviewPosts(
  client: Pick<PrismaClient, "post">,
): Promise<CommunityPreviewData> {
  const postSelect = {
    id: true,
    title: true,
    body: true,
    author: { select: authorSelect },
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
    tags: {
      select: {
        slug: true,
        name: true,
      },
      orderBy: { name: "asc" as const },
    },
  };

  const [discussions, tripReports] = await Promise.all([
    client.post.findMany({
      where: {
        type: PostType.DISCUSSION,
        status: ContentStatus.PUBLISHED,
        ...publicCommunityPostVisibility,
      },
      select: postSelect,
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
    client.post.findMany({
      where: {
        type: PostType.TRIP_REPORT,
        status: ContentStatus.PUBLISHED,
        ...publicCommunityPostVisibility,
      },
      select: postSelect,
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
  ]);

  return {
    discussions: discussions.map(mapCommunityPost),
    tripReports: tripReports.map(mapCommunityPost),
  };
}

const getCachedCommunityPreviewPosts = unstable_cache(
  () => loadCommunityPreviewPosts(prisma),
  ["public-community-preview-v1", "safe-byline-v3"],
  {
    revalidate: PUBLIC_COMMUNITY_REVALIDATE_SECONDS,
    tags: [PUBLIC_COMMUNITY_CACHE_TAG],
  },
);

export function getCommunityPreviewPosts(): Promise<CommunityPreviewData> {
  return getCachedCommunityPreviewPosts();
}
