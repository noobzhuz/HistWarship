import { ModerationControl } from "@/components/community/moderation-control";
import { RemovedContent } from "@/components/community/removed-content";
import { AuthorIdentity } from "@/components/community/author-identity";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, MapPin, Pencil, Ship as ShipIcon } from "lucide-react";

import { DeletePostControl } from "@/app/community/posts/[id]/delete-post-control";
import { CommentsSection } from "@/app/community/posts/[id]/comments/comments-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getViewer } from "@/lib/auth";
import { getPublishedCommentThreadsForPost } from "@/lib/community-comments/data";
import {
  getPublishedCommunityPostById,
  type CommunityPostDetail,
} from "@/lib/community-data";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    removed?: string | string[];
    updated?: string | string[];
    comment?: string | string[];
  }>;
};

export const dynamic = "force-dynamic";

const dateFormatter = new Intl.DateTimeFormat("en", {
  month: "long",
  day: "numeric",
  year: "numeric",
});

const postTypeLabels: Record<CommunityPostDetail["type"], string> = {
  DISCUSSION: "Discussion",
  ARTICLE: "Article",
  TRIP_REPORT: "Trip report",
};

const metadataDescription = (body: string) => {
  const normalizedBody = body.replace(/\s+/g, " ").trim();

  if (normalizedBody.length <= 160) return normalizedBody;

  return `${normalizedBody.slice(0, 157).trimEnd()}...`;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const post = await getPublishedCommunityPostById(id);

  if (!post) return { title: "Community post" };

  return {
    title: post.title,
    description: metadataDescription(post.body),
  };
}

export default async function CommunityPostPage({ params, searchParams }: PageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [post, viewer] = await Promise.all([
    getPublishedCommunityPostById(id),
    getViewer(),
  ]);

  const admin = viewer?.role === "ADMIN";
  if (!post || (query.removed === "1" && !admin)) notFound();

  const commentThreads = await getPublishedCommentThreadsForPost(id, viewer?.id ?? null);

  const canManage = post.type === "DISCUSSION" && viewer?.id === post.authorId;
  const showUpdatedMessage = query.updated === "1";
  const commentSuccessMessage = query.comment === "created"
    ? "Your comment was posted."
    : query.comment === "updated"
      ? "Your comment was updated."
      : query.comment === "deleted"
        ? "Your comment was deleted."
        : null;

  return (
    <div className="mx-auto max-w-4xl px-5 py-12 sm:py-16 lg:px-8">
      <Link
        href="/community"
        className="inline-flex items-center gap-2 text-sm font-bold text-sky-800 hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to community
      </Link>

      {showUpdatedMessage && (
        <p role="status" className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
          Your discussion was updated.
        </p>
      )}

      <article className="mt-8">
        <header>
          <Badge>{postTypeLabels[post.type]}</Badge>
          <h1 className="mt-5 break-words text-4xl font-black tracking-tight text-slate-950 [overflow-wrap:anywhere] sm:text-5xl">
            {post.title}
          </h1>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-slate-500">
            <span className="inline-flex items-center gap-2">
              <AuthorIdentity author={post} />
            </span>
            <time dateTime={post.createdAt.toISOString()} className="inline-flex items-center gap-2">
              <CalendarDays className="size-4" aria-hidden="true" />
              Posted {dateFormatter.format(post.createdAt)}
            </time>
          </div>
        </header>

        <Card className="mt-8">
          <CardContent className="p-6 sm:p-8">
            <div className="whitespace-pre-wrap break-words text-base leading-8 text-slate-700 [overflow-wrap:anywhere] sm:text-lg">
              {post.body}
            </div>
          </CardContent>
        </Card>

        {post.tags.length > 0 && (
          <section className="mt-8" aria-labelledby="post-tags-heading">
            <h2 id="post-tags-heading" className="text-sm font-black uppercase tracking-widest text-slate-500">
              Tags
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span key={tag.slug} className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900">
                  {tag.name}
                </span>
              ))}
            </div>
          </section>
        )}

        {(post.ship || post.site) && (
          <section className="mt-10" aria-labelledby="related-places-heading">
            <h2 id="related-places-heading" className="text-2xl font-black text-slate-950">
              Related places
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {post.ship && (
                <Link
                  href={`/ships/${post.ship.slug}`}
                  className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 font-bold text-slate-900 shadow-sm transition hover:border-sky-300 hover:text-sky-800"
                >
                  <ShipIcon className="size-5 shrink-0 text-sky-800" aria-hidden="true" />
                  <span>
                    <span className="block text-xs uppercase tracking-widest text-slate-500">Ship</span>
                    <span className="mt-1 block break-words [overflow-wrap:anywhere]">{post.ship.name}</span>
                  </span>
                </Link>
              )}
              {post.site && (
                <Link
                  href={`/sites/${post.site.slug}`}
                  className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 font-bold text-slate-900 shadow-sm transition hover:border-sky-300 hover:text-sky-800"
                >
                  <MapPin className="size-5 shrink-0 text-sky-800" aria-hidden="true" />
                  <span>
                    <span className="block text-xs uppercase tracking-widest text-slate-500">Museum site</span>
                    <span className="mt-1 block break-words [overflow-wrap:anywhere]">{post.site.name}</span>
                  </span>
                </Link>
              )}
            </div>
          </section>
        )}

        {admin && (
          <ModerationControl postId={post.id} commentId={null} action="REMOVE" label="post"
            revision={post.updatedAt.getTime()} />
        )}

        {canManage && (
          <section className="mt-10 rounded-3xl border border-slate-200 bg-slate-50 p-5 sm:p-6" aria-labelledby="manage-discussion-heading">
            <h2 id="manage-discussion-heading" className="text-lg font-black text-slate-950">
              Manage your discussion
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Update this discussion or remove it from public view.
            </p>
            <div className="mt-5 flex flex-wrap items-start gap-3">
              <Button asChild variant="outline">
                <Link href={`/community/posts/${post.id}/edit`}>
                  <Pencil className="size-4" aria-hidden="true" />
                  Edit discussion
                </Link>
              </Button>
              <DeletePostControl postId={post.id} />
            </div>
          </section>
        )}
      </article>

      {admin && (
        <div className="mt-8" id="removed">
          <Link prefetch={false} className="text-sm font-semibold text-sky-900 underline"
            href={query.removed === "1" ? `/community/posts/${post.id}#comments` : `/community/posts/${post.id}?removed=1#removed`}>
            {query.removed === "1" ? "Hide removed comments" : "Show removed comments and replies"}
          </Link>
          {query.removed === "1" && <RemovedContent postId={post.id} />}
        </div>
      )}
      <CommentsSection
        admin={admin}
        postId={post.id}
        threads={commentThreads ?? []}
        viewerUsername={viewer?.username}
        viewerAvatar={viewer?.avatarUrl}
        viewerName={viewer ? viewer.displayName?.trim() || "Community contributor" : null}
        successMessage={commentSuccessMessage}
      />
    </div>
  );
}
