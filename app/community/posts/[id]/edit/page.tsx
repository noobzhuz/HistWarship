import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";

import { EditPostForm } from "@/app/community/posts/[id]/edit/edit-post-form";
import { Card, CardContent } from "@/components/ui/card";
import { getViewer } from "@/lib/auth";
import {
  getCommunityPostTargetOptions,
  getOwnedPublishedDiscussionForEdit,
} from "@/lib/community-data";

type PageProps = {
  params: Promise<{ id: string }>;
};

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Edit discussion" };

export default async function EditCommunityPostPage({ params }: PageProps) {
  const [{ id }, viewer] = await Promise.all([params, getViewer()]);

  if (!viewer) redirect("/auth/login");

  const post = await getOwnedPublishedDiscussionForEdit(id, viewer.id);

  if (!post) notFound();

  const targets = await getCommunityPostTargetOptions();

  const initialTarget = post.shipId
    ? `ship:${post.shipId}`
    : post.siteId
      ? `site:${post.siteId}`
      : "";

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 sm:py-16 lg:px-8">
      <Link
        href={`/community/posts/${post.id}`}
        className="inline-flex items-center gap-2 text-sm font-bold text-sky-800 hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to discussion
      </Link>

      <Card className="mt-8">
        <CardContent className="p-6 sm:p-10">
          <span className="grid size-12 place-items-center rounded-2xl bg-sky-100 text-sky-800">
            <Pencil className="size-6" aria-hidden="true" />
          </span>
          <p className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-sky-800">Manage discussion</p>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
            Edit your discussion
          </h1>
          <p className="mt-4 leading-7 text-slate-600">
            Update the plain-text title, discussion, or related place. The author and publication status will not change.
          </p>

          <EditPostForm
            postId={post.id}
            initialTitle={post.title}
            initialBody={post.body}
            initialTarget={initialTarget}
            targets={targets}
          />
        </CardContent>
      </Card>
    </div>
  );
}
