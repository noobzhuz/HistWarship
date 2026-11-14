import Link from "next/link";
import { ArrowRight, MessagesSquare, Plus } from "lucide-react";

import { RelatedPostList } from "@/components/community/related-post-list";
import { Button } from "@/components/ui/button";
import {
  buildCreateDiscussionHref,
  buildFilteredCommunityHref,
  type CommunityEntityKind,
  type RelatedCommunityPost,
} from "@/lib/community-data";

type RelatedCommunitySectionProps = {
  entityKind: CommunityEntityKind;
  entityName: string;
  entitySlug: string;
  posts: RelatedCommunityPost[];
};

export function RelatedCommunitySection({
  entityKind,
  entityName,
  entitySlug,
  posts,
}: RelatedCommunitySectionProps) {
  const emptyText = entityKind === "ship"
    ? `No published community posts about ${entityName} yet.`
    : `No published community posts directly about ${entityName} yet. Conversations about individual ships appear on their ship pages.`;
  const viewAllHref = buildFilteredCommunityHref({ kind: entityKind, slug: entitySlug });
  const createDiscussionHref = buildCreateDiscussionHref({ kind: entityKind, slug: entitySlug });

  return (
    <section className="mt-12 rounded-3xl border border-slate-200 bg-slate-50 p-6 sm:p-8" aria-labelledby="community-heading">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-sky-100 text-sky-800">
          <MessagesSquare className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 id="community-heading" className="text-2xl font-black text-slate-950">Community</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Questions, shared knowledge, and visit reports connected directly to this {entityKind === "ship" ? "ship" : "museum site"}.
          </p>
        </div>
      </div>

      <div className="mt-6">
        <RelatedPostList posts={posts} emptyText={emptyText} compact />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button asChild>
          <Link href={createDiscussionHref}>
            <Plus className="size-4" aria-hidden="true" />
            Start a discussion
          </Link>
        </Button>
        {posts.length > 0 && (
          <Button asChild variant="outline">
            <Link href={viewAllHref}>
              View all community posts <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        )}
      </div>
    </section>
  );
}
