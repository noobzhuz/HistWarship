import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, MapPin, Ship as ShipIcon, UserRound } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  getPublishedCommunityPostById,
  type CommunityPostDetail,
} from "@/lib/community-data";

type PageProps = {
  params: Promise<{ id: string }>;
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

export default async function CommunityPostPage({ params }: PageProps) {
  const { id } = await params;
  const post = await getPublishedCommunityPostById(id);

  if (!post) notFound();

  return (
    <div className="mx-auto max-w-4xl px-5 py-12 sm:py-16 lg:px-8">
      <Link
        href="/community"
        className="inline-flex items-center gap-2 text-sm font-bold text-sky-800 hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to community
      </Link>

      <article className="mt-8">
        <header>
          <Badge>{postTypeLabels[post.type]}</Badge>
          <h1 className="mt-5 break-words text-4xl font-black tracking-tight text-slate-950 [overflow-wrap:anywhere] sm:text-5xl">
            {post.title}
          </h1>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-slate-500">
            <span className="inline-flex items-center gap-2">
              <UserRound className="size-4" aria-hidden="true" />
              {post.authorName}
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
      </article>
    </div>
  );
}
