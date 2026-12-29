import { getViewer } from "@/lib/auth";
import { removedContent } from "@/lib/moderation";
import { prisma } from "@/lib/prisma";
import { ModerationControl } from "./moderation-control";

export async function RemovedContent({ postId }: { postId?: string }) {
  const items = await removedContent(prisma, await getViewer(), postId);
  return (
    <section className="my-6 space-y-4 rounded-2xl border border-amber-200 bg-amber-50 p-5">
      <h2 className="font-bold">{postId ? "Removed comments and replies" : "Removed posts"} &middot; Admin only</h2>
      {!items.length && <p>Nothing to restore.</p>}
      {items.map(item => (
        <article key={item.commentId ?? item.postId} className="rounded-xl bg-white p-4 [overflow-wrap:anywhere]">
          <h3 className="font-bold">{item.title}</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{item.body}</p>
          <ModerationControl postId={item.postId} commentId={item.commentId} revision={item.revision}
            action="RESTORE" label={item.commentId ? item.title.toLowerCase() : "post"} />
        </article>
      ))}
    </section>
  );
}
