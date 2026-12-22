import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, MessageCircle } from "lucide-react";

import { CreatePostForm } from "@/app/community/posts/new/create-post-form";
import { Card, CardContent } from "@/components/ui/card";
import { getViewer } from "@/lib/auth";
import {
  getCommunityPostTargetOptions,
  getDiscussionCreationContext,
} from "@/lib/community-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Start a discussion" };

type NewCommunityPostPageProps = {
  searchParams: Promise<{
    ship?: string | string[];
    site?: string | string[];
  }>;
};

export default async function NewCommunityPostPage({ searchParams }: NewCommunityPostPageProps) {
  const [viewer, query] = await Promise.all([getViewer(), searchParams]);

  if (!viewer) redirect("/auth/login");

  const [targets, context] = await Promise.all([
    getCommunityPostTargetOptions(),
    getDiscussionCreationContext(query),
  ]);

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 sm:py-16 lg:px-8">
      <Link
        href="/community"
        className="inline-flex items-center gap-2 text-sm font-bold text-sky-800 hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to community
      </Link>

      <Card className="mt-8">
        <CardContent className="p-6 sm:p-10">
          <span className="grid size-12 place-items-center rounded-2xl bg-amber-100 text-amber-800">
            <MessageCircle className="size-6" aria-hidden="true" />
          </span>
          <p className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-sky-800">Community discussion</p>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
            Start a discussion
          </h1>
          <p className="mt-4 leading-7 text-slate-600">
            Ask a question or share useful knowledge about preserved ships, museum visits, naval history, or preservation work.
          </p>

          <CreatePostForm
            authorUsername={viewer.username}
            avatarUrl={viewer.avatarUrl}
            authorName={viewer.displayName?.trim() || "Community contributor"}
            targets={targets}
            initialTarget={context.initialTarget}
            targetWarning={context.warning}
          />
        </CardContent>
      </Card>
    </div>
  );
}
