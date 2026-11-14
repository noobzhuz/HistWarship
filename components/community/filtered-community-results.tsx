import Link from "next/link";
import { ArrowLeft, ArrowRight, MapPin, Ship as ShipIcon } from "lucide-react";

import { RelatedPostList } from "@/components/community/related-post-list";
import { Button } from "@/components/ui/button";
import {
  buildFilteredCommunityHref,
  type CommunityEntityTarget,
  type FilteredCommunityPage,
} from "@/lib/community-data";

type FilteredCommunityResultsProps = {
  target: CommunityEntityTarget;
  page: FilteredCommunityPage;
};

export function FilteredCommunityResults({ target, page }: FilteredCommunityResultsProps) {
  const TargetIcon = target.kind === "ship" ? ShipIcon : MapPin;
  const targetLabel = target.kind === "ship" ? "ship" : "museum site";
  const emptyText = `No published community posts are directly associated with this ${targetLabel} yet.`;

  return (
    <div className="mx-auto max-w-4xl px-5 py-16 lg:px-8">
      <Link href="/community" className="inline-flex items-center gap-2 text-sm font-bold text-sky-800 hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to all community posts
      </Link>

      <header className="mt-8 rounded-3xl border border-sky-200 bg-sky-50 p-6 sm:p-8">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-sky-800">Filtered community</p>
        <h1 className="mt-3 break-words text-3xl font-black tracking-tight text-slate-950 [overflow-wrap:anywhere] sm:text-5xl">
          Community about {target.name}
        </h1>
        <p className="mt-4 leading-7 text-slate-600">
          Showing published discussions and trip reports directly associated with this {targetLabel}.
        </p>
        <Link href={target.href} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-sky-800 hover:underline">
          <TargetIcon className="size-4" aria-hidden="true" />
          View {target.name}
        </Link>
      </header>

      <section className="mt-10" aria-labelledby="filtered-posts-heading">
        <h2 id="filtered-posts-heading" className="sr-only">Filtered community posts</h2>
        <RelatedPostList posts={page.items} emptyText={emptyText} />
      </section>

      {page.nextCursor && (
        <div className="mt-8 flex justify-end">
          <Button asChild variant="outline">
            <Link href={buildFilteredCommunityHref(target, page.nextCursor)}>
              Older posts <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
