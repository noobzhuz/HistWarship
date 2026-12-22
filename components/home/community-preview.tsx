import { AuthorIdentity } from "@/components/community/author-identity";
import Link from "next/link";
import { Map, MessageCircle, NotebookText } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import {
  getCommunityPreviewPosts,
  type CommunityPreviewData,
  type CommunityPreviewPost,
} from "@/lib/home-data";

type PreviewSection = {
  title: string;
  icon: typeof MessageCircle;
  text: string;
  emptyText: string;
  posts: CommunityPreviewPost[];
};

function PreviewPostList({ posts, emptyText }: { posts: CommunityPreviewPost[]; emptyText: string }) {
  if (posts.length === 0) {
    return <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-slate-500"><Map className="size-4" /> {emptyText}</p>;
  }

  return (
    <div className="mt-5 space-y-4">
      {posts.map((post) => (
        <article key={post.id} className="rounded-2xl border border-slate-200 p-4">
          <h4 className="font-black text-slate-950">
            <Link href={`/community/posts/${post.id}`} className="hover:text-sky-800 hover:underline">
              {post.title}
            </Link>
          </h4>
          <p className="mt-2 text-sm leading-6 text-slate-600">{post.excerpt}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-semibold text-slate-500">
            <span className="inline-flex items-center gap-2"><AuthorIdentity author={post} /></span>
            {post.targetHref ? (
              <Link href={post.targetHref} className="text-sky-800 hover:underline">{post.targetLabel}</Link>
            ) : (
              <span>{post.targetLabel}</span>
            )}
          </div>
          {post.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span key={tag.slug} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">{tag.name}</span>
              ))}
            </div>
          )}
        </article>
      ))}
      <Link href="/community" className="inline-flex text-sm font-bold text-sky-800 hover:underline">
        Explore the community
      </Link>
    </div>
  );
}

function CommunityPreviewHeader() {
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-bold uppercase tracking-widest text-sky-800">Community</p>
      <h2 id="community-preview-heading" className="mt-2 text-3xl font-black tracking-tight text-slate-950">Stories and practical knowledge</h2>
      <p className="mt-4 leading-7 text-slate-600">Read discussions connected to ships, museums, preservation, and visiting experiences. Signed-in members can start a discussion.</p>
    </div>
  );
}

export function CommunityPreview({ preview }: { preview: CommunityPreviewData }) {
  const previews: PreviewSection[] = [
  {
    title: "Recent Discussions",
    icon: MessageCircle,
    text: "Questions and shared knowledge from the Warship Explorer community.",
    emptyText: "No discussions yet.",
    posts: preview.discussions,
  },
  {
    title: "Recent Trip Reports",
    icon: NotebookText,
    text: "First-hand visit reports with practical details for other explorers.",
    emptyText: "No trip reports yet.",
    posts: preview.tripReports,
  },
  ];

  return (
    <section data-community-preview-state="ready" className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-20" aria-labelledby="community-preview-heading">
      <CommunityPreviewHeader />
      <div className="mt-9 grid gap-6 md:grid-cols-2">
        {previews.map(({ title, icon: Icon, text, emptyText, posts }) => (
          <Card key={title}>
            <CardContent>
              <span className="grid size-12 place-items-center rounded-2xl bg-sky-100 text-sky-800"><Icon className="size-6" /></span>
              <div className="mt-5 flex items-center gap-2">
                <h3 className="text-xl font-black text-slate-950">{title}</h3>
              </div>
              <p className="mt-3 leading-7 text-slate-600">{text}</p>
              <PreviewPostList posts={posts} emptyText={emptyText} />
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}

export function CommunityPreviewFallback() {
  return (
    <section data-community-preview-state="loading" className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-20" aria-labelledby="community-preview-heading" aria-busy="true">
      <CommunityPreviewHeader />
      <div className="mt-9 grid gap-6 md:grid-cols-2" aria-hidden="true">
        {["discussions", "trip-reports"].map((section) => (
          <Card key={section} className="min-h-[32rem]">
            <CardContent>
              <div className="size-12 rounded-2xl bg-slate-100" />
              <div className="mt-5 h-6 w-48 rounded bg-slate-100" />
              <div className="mt-3 h-14 rounded bg-slate-100" />
              <div className="mt-5 space-y-4">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="h-24 rounded-2xl border border-slate-200 bg-slate-50" />
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}

function CommunityPreviewUnavailable() {
  return (
    <section data-community-preview-state="error" className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-20" aria-labelledby="community-preview-heading">
      <CommunityPreviewHeader />
      <Card className="mt-9 border-dashed">
        <CardContent>
          <p className="font-semibold text-slate-600">Community stories are temporarily unavailable. The atlas remains ready to explore.</p>
        </CardContent>
      </Card>
    </section>
  );
}

export async function CommunityPreviewStream() {
  try {
    return <CommunityPreview preview={await getCommunityPreviewPosts()} />;
  } catch (error) {
    console.error(
      "Homepage Community preview failed.",
      error instanceof Error ? { name: error.name } : { name: "UnknownError" },
    );
    return <CommunityPreviewUnavailable />;
  }
}
