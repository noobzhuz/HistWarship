import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CommunityFeed, ConversationEntry } from "@/components/community/community-feed";
import { FeedControls } from "@/components/community/feed-controls";
import { getViewer } from "@/lib/auth";
import {
  getCommunityEntityTarget,
  getCommunityPagePosts,
  parseCommunityCursor,
  parseCommunityFilters,
  type CommunityEntityTarget,
} from "@/lib/community-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Community" };

type CommunityPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function CommunityPage({ searchParams }: CommunityPageProps) {
  const query = await searchParams;
  const filters = parseCommunityFilters(query);
  const cursor = parseCommunityCursor(query.cursor);
  if (!filters || (query.cursor !== undefined && !cursor)) notFound();

  const [page, viewer, ship, site] = await Promise.all([
    getCommunityPagePosts(filters, cursor),
    getViewer(),
    filters.ship ? getCommunityEntityTarget({ kind: "ship", slug: filters.ship }) : null,
    filters.site ? getCommunityEntityTarget({ kind: "site", slug: filters.site }) : null,
  ]);
  if ((filters.ship && !ship) || (filters.site && !site)) notFound();
  const targets = [ship, site].filter((target): target is CommunityEntityTarget => target !== null);

  return (
    <div className="mx-auto min-h-[calc(100dvh-10rem)] max-w-4xl px-4 pt-4 pb-12 sm:px-6 sm:pt-8">
      <h1 className="sr-only">Community</h1>
      {query.deleted === "1" && (
        <p role="status" className="mb-3 text-sm font-semibold text-emerald-800">
          Your discussion was deleted and is no longer publicly visible.
        </p>
      )}
      <ConversationEntry viewer={viewer} target={ship ?? site} />
      <FeedControls filters={filters} ship={ship?.name} site={site?.name} />
      <CommunityFeed page={page} filters={filters} targets={targets} paginated={Boolean(cursor)} />
    </div>
  );
}
