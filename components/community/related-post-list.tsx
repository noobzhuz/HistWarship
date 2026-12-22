import { AuthorIdentity } from "@/components/community/author-identity";
import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { RelatedCommunityPost } from "@/lib/community-data";

type RelatedPostListProps = {
  posts: RelatedCommunityPost[];
  emptyText: string;
  compact?: boolean;
};

export function RelatedPostList({ posts, emptyText, compact = false }: RelatedPostListProps) {
  if (posts.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5">
        <p className="text-sm font-semibold leading-6 text-slate-600">{emptyText}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {posts.map((post) => (
        <article key={post.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center gap-3">
            <Badge className="bg-slate-100 text-slate-700">{post.typeLabel}</Badge>
            <time
              dateTime={post.createdAt.toISOString()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500"
            >
              <CalendarDays className="size-3.5" aria-hidden="true" />
              {post.createdAtLabel}
            </time>
          </div>
          <h3 className={`${compact ? "text-lg" : "text-xl"} mt-3 break-words font-black tracking-tight text-slate-950 [overflow-wrap:anywhere]`}>
            <Link href={post.postHref} className="hover:text-sky-800 hover:underline">
              {post.title}
            </Link>
          </h3>
          <p className={`${compact ? "line-clamp-2" : ""} mt-3 break-words leading-7 text-slate-600 [overflow-wrap:anywhere]`}>
            {post.excerpt}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500">
              <AuthorIdentity author={post} />
            </span>
            {!compact && (
              <Link
                href={post.postHref}
                className="inline-flex items-center gap-2 text-sm font-bold text-sky-800 hover:underline"
              >
                Read post <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
