import { ModerationControl } from "@/components/community/moderation-control";
import { AuthorIdentity } from "@/components/community/author-identity";
import Link from "next/link";
import { MessageCircle } from "lucide-react";

import { CommentForm } from "@/app/community/posts/[id]/comments/comment-form";
import { CommentManagementControls } from "@/app/community/posts/[id]/comments/comment-management-controls";
import { CommentTargetHighlighter } from "@/app/community/posts/[id]/comments/comment-target-highlighter";
import { Card, CardContent } from "@/components/ui/card";
import type { CommunityCommentThread } from "@/lib/community-comments/data";
import { commentAnchorId } from "@/lib/community-comments/links";

const dateFormatter = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

type CommentsSectionProps = {
  admin?: boolean;
  postId: string;
  threads: CommunityCommentThread[];
  viewerUsername?: string | null;
  viewerAvatar?: string | null;
  viewerName: string | null;
  successMessage: string | null;
};

export function CommentsSection({
  admin = false,
  postId,
  threads,
  viewerUsername,
  viewerAvatar,
  viewerName,
  successMessage,
}: CommentsSectionProps) {
  const visibleCommentCount = threads.reduce(
    (count, thread) => count + (thread.kind === "published" ? 1 : 0) + thread.replies.length,
    0,
  );

  return (
    <section id="comments" className="mt-14 scroll-mt-20" aria-labelledby="comments-heading">
      <CommentTargetHighlighter />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-sky-800">Community conversation</p>
          <h2 id="comments-heading" className="mt-2 text-3xl font-black tracking-tight text-slate-950">
            Comments
          </h2>
        </div>
        <p className="text-sm font-semibold text-slate-500">
          {`${visibleCommentCount} ${visibleCommentCount === 1 ? "comment" : "comments"}`}
        </p>
      </div>

      {successMessage && (
        <p role="status" className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
          {successMessage}
        </p>
      )}

      <Card className="mt-6 bg-slate-50">
        <CardContent>
          {viewerName ? (
            <CommentForm postId={postId} authorName={viewerName} avatarUrl={viewerAvatar} authorUsername={viewerUsername} />
          ) : (
            <p className="text-sm leading-6 text-slate-600">
              <Link href="/auth/login" className="font-bold text-sky-800 hover:underline">
                Sign in to comment
              </Link>{" "}
              and join the conversation. Reading remains open to everyone.
            </p>
          )}
        </CardContent>
      </Card>

      {threads.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
          <MessageCircle className="mx-auto size-6 text-slate-400" aria-hidden="true" />
          <p className="mt-3 font-semibold text-slate-600">No comments yet. Start the conversation.</p>
        </div>
      ) : (
        <ol className="mt-6 space-y-4">
          {threads.map((thread) => (
            <li
              key={thread.id}
              id={commentAnchorId(thread.id)}
              className="comment-anchor-target scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6"
            >
              {thread.kind === "published" ? (
                <article>
                  <header className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
                    <span className="inline-flex items-center gap-2 font-bold text-slate-800">
                      <AuthorIdentity author={thread} />
                    </span>
                    <time dateTime={thread.createdAt.toISOString()}>
                      {dateFormatter.format(thread.createdAt)}
                    </time>
                  </header>
                  <div className="mt-4 whitespace-pre-wrap break-words leading-7 text-slate-700 [overflow-wrap:anywhere]">
                    {thread.body}
                  </div>
                  {admin && thread.updatedAt && (
                    <ModerationControl postId={postId} commentId={thread.id} action="REMOVE"
                      label="comment" revision={thread.updatedAt.getTime()} />
                  )}
                  {thread.canManage && (
                    <CommentManagementControls
                      postId={postId}
                      commentId={thread.id}
                      initialBody={thread.body}
                    />
                  )}
                  {viewerName && (
                    <div className="mt-3">
                      <CommentForm postId={postId} parentId={thread.id} authorName={viewerName} avatarUrl={viewerAvatar} authorUsername={viewerUsername} />
                    </div>
                  )}
                </article>
              ) : (
                <p className="text-sm italic text-slate-500">{thread.kind === "removed" ? "Comment removed by an administrator" : "Comment deleted"}</p>
              )}

              {thread.replies.length > 0 && (
                <ol className="mt-4 ml-4 space-y-3 border-l border-slate-200 pl-4 sm:ml-8 sm:pl-6" aria-label="Replies">
                  {thread.replies.map((reply) => (
                    <li
                      key={reply.id}
                      id={commentAnchorId(reply.id)}
                      className="comment-anchor-target scroll-mt-24 rounded-2xl"
                    >
                      <article className="rounded-2xl bg-slate-50 p-4 sm:p-5">
                        <header className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
                          <span className="inline-flex items-center gap-2 font-bold text-slate-800">
                            <AuthorIdentity author={reply} />
                          </span>
                          <time dateTime={reply.createdAt.toISOString()}>
                            {dateFormatter.format(reply.createdAt)}
                          </time>
                        </header>
                        <div className="mt-3 whitespace-pre-wrap break-words leading-7 text-slate-700 [overflow-wrap:anywhere]">
                          {reply.body}
                        </div>
                        {admin && reply.updatedAt && (
                          <ModerationControl postId={postId} commentId={reply.id} action="REMOVE"
                            label="reply" revision={reply.updatedAt.getTime()} />
                        )}
                        {reply.canManage && (
                          <CommentManagementControls
                            postId={postId}
                            commentId={reply.id}
                            initialBody={reply.body}
                          />
                        )}
                      </article>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
