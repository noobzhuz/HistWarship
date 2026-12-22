import Link from "next/link";
import { ArrowRight, Landmark, MessageCircle, MessagesSquare, Plus, Ship } from "lucide-react";

import { FeedAvatar } from "@/components/community/feed-avatar";
import { Button } from "@/components/ui/button";
import type { Viewer } from "@/lib/auth";
import { buildCreateDiscussionHref, type CommunityEntityTarget, type CommunityPageData } from "@/lib/community-data";
import { communityHref, type CommunityFilters } from "@/lib/community-feed";
import { cn } from "@/lib/utils";

export function ConversationEntry({ viewer, target }: {
  viewer: Omit<Viewer, "username"> | null;
  target: CommunityEntityTarget | null;
}) {
  const href = target ? buildCreateDiscussionHref(target) : "/community/posts/new";
  return (
    <Link href={viewer ? href : "/auth/login"} prefetch={false}
      className="group mb-2 flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-600 transition-colors hover:border-sky-300 sm:mb-3 sm:px-4">
      {viewer ? (
        <FeedAvatar name={viewer.displayName?.trim() || "Community contributor"} url={viewer.avatarUrl} />
      ) : (
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sky-100 text-sky-900">
          <MessagesSquare className="size-5" aria-hidden />
        </span>
      )}
      <span className="flex-1 group-hover:text-sky-900 sm:text-base">
        {viewer ? "Start a conversation..." : "Sign in to join the conversation."}
      </span>
      <Button asChild className="h-9 shrink-0 px-4 group-hover:bg-amber-300">
        <span>{viewer && <Plus className="size-4" aria-hidden />}{viewer ? "Post" : "Sign in"}</span>
      </Button>
    </Link>
  );
}

const relative = new Intl.RelativeTimeFormat("en");
const intervals = [
  ["year", 31536000], ["month", 2592000], ["day", 86400],
  ["hour", 3600], ["minute", 60],
] as const;

function relativeTime(iso: string, now: number) {
  const seconds = (now - Date.parse(iso)) / 1000;
  for (const [unit, length] of intervals) {
    if (seconds >= length) return relative.format(-Math.floor(seconds / length), unit);
  }
  return "Just now";
}

export function CommunityFeed({ page, filters, targets, paginated }: {
  page: CommunityPageData;
  filters: CommunityFilters;
  targets: CommunityEntityTarget[];
  paginated: boolean;
}) {
  const now = Date.now();
  const filtered = Boolean(targets.length || filters.type);
  const reset = <Link href="/community" className="shrink-0 font-bold text-sky-800 hover:underline">Reset all</Link>;

  return (
    <section aria-label="Community posts">
      {(targets.length > 0 || paginated || (page.items.length > 0 && (filtered || filters.sort))) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-slate-200 py-2 text-sm">
          {targets.map((target) => (
            <Link key={target.kind} href={target.href} prefetch={false}
              className="font-semibold text-sky-800 hover:underline [overflow-wrap:anywhere]">
              {target.name}
            </Link>
          ))}
          {paginated && <Link href={communityHref(filters)} className="font-semibold text-sky-800 hover:underline">First page</Link>}
          {page.items.length > 0 && <span className="ml-auto">{reset}</span>}
        </div>
      )}
      {!page.items.length && (
        <div className="py-12 text-center text-sm text-slate-600">
          <MessagesSquare className="mx-auto mb-3 size-7 text-sky-800" aria-hidden />
          {filtered || paginated ? (
            <>
              <h2 className="mb-2 text-lg font-bold text-slate-950">No matching posts found</h2>
              {reset}
            </>
          ) : (
            <>
              <h2 className="text-lg font-bold text-slate-950">Start the first discussion</h2>
              <p className="mt-1">Ask about a ship or share a tip from a museum visit.</p>
            </>
          )}
        </div>
      )}
      {page.items.map((post) => {
        const href = `/community/posts/${post.id}`;
        return (
          <article key={post.id} className="border-b border-slate-200 py-5 [overflow-wrap:anywhere] sm:py-6">
            <div className="flex items-center gap-2 sm:gap-3">
              <FeedAvatar name={post.authorName} url={post.avatarUrl} />
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-sm">
                <span className="font-bold text-slate-900">{post.authorName}</span>
                <time dateTime={post.createdAt} title={new Date(post.createdAt).toUTCString()}
                  className="text-xs text-slate-600 sm:text-sm">
                  <span aria-hidden className="mr-2 text-slate-400">·</span>{relativeTime(post.createdAt, now)}
                </time>
              </div>
              <span className={cn("ml-auto shrink-0 rounded-md px-2 py-1 text-[10px] font-bold tracking-wider uppercase sm:text-xs",
                post.typeLabel === "Discussion" ? "bg-sky-100 text-sky-900" : "bg-amber-100 text-amber-900")}>
                {post.typeLabel}
              </span>
            </div>
            <h2 className="mt-3 text-lg leading-snug font-bold tracking-tight text-slate-950 sm:text-xl">
              <Link href={href} prefetch={false} className="hover:text-sky-800 hover:underline">{post.title}</Link>
            </h2>
            <p className="mt-1.5 line-clamp-3 text-[15px] leading-6 text-slate-600 sm:text-base">{post.excerpt}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-semibold sm:text-sm">
              {post.ship && (
                <Link href={`/ships/${post.ship.slug}`} prefetch={false}
                  className="inline-flex items-center gap-1.5 text-sky-800 hover:underline">
                  <Ship className="size-4 shrink-0" aria-hidden />{post.ship.name}
                </Link>
              )}
              {post.site && (
                <Link href={`/sites/${post.site.slug}`} prefetch={false}
                  className="inline-flex items-center gap-1.5 text-sky-800 hover:underline">
                  <Landmark className="size-4 shrink-0" aria-hidden />{post.site.name}
                </Link>
              )}
              {post.editHref && <Link href={post.editHref} className="font-semibold text-sky-800 hover:underline">Edit discussion</Link>}
              <Link href={`${href}#comments`} prefetch={false}
                className="inline-flex items-center gap-1.5 text-slate-600 hover:text-sky-800 hover:underline sm:ml-auto">
                <MessageCircle className="size-4" aria-hidden />
                {post.commentCount} {post.commentCount === 1 ? "comment" : "comments"}
              </Link>
            </div>
          </article>
        );
      })}
      {page.nextCursor && (
        <div className="mt-6 flex justify-end">
          <Button asChild variant="outline">
            <Link href={communityHref(filters, page.nextCursor)}>
              {filters.sort ? "Newer posts" : "Older posts"} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Button>
        </div>
      )}
    </section>
  );
}
