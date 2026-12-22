import { AuthorIdentity } from "@/components/community/author-identity";
import Link from "next/link";
import { ArrowRight, MessageCircle, Ship, MapPin, Reply } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type {
  ActivityPage,
  MyCommentActivity,
  ResponseToMeActivity,
} from "@/lib/account-activity";

const dateFormatter = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function ContextLinks({
  ship,
  site,
}: Pick<MyCommentActivity, "ship" | "site">) {
  if (!ship && !site) return null;

  return (
    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-slate-600">
      {ship && (
        <Link href={`/ships/${ship.slug}`} className="inline-flex items-center gap-1.5 text-sky-800 hover:underline">
          <Ship className="size-4" aria-hidden="true" />
          {ship.name}
        </Link>
      )}
      {site && (
        <Link href={`/sites/${site.slug}`} className="inline-flex items-center gap-1.5 text-sky-800 hover:underline">
          <MapPin className="size-4" aria-hidden="true" />
          {site.name}
        </Link>
      )}
    </div>
  );
}

export function MyCommentsList({ page }: { page: ActivityPage<MyCommentActivity> }) {
  if (page.items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
        <MessageCircle className="mx-auto size-7 text-slate-400" aria-hidden="true" />
        <h2 className="mt-4 text-xl font-black text-slate-950">You haven&apos;t joined a conversation yet.</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">Browse published discussions and add something helpful.</p>
        <Button asChild className="mt-5">
          <Link href="/community">Browse community</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {page.items.map((item) => (
        <Card key={item.id}>
          <CardContent className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-slate-100 text-slate-700">
                {item.kind === "reply" ? "Reply" : "Comment"}
              </Badge>
              <span className="text-xs font-semibold text-slate-500">{dateFormatter.format(item.createdAt)}</span>
              {item.parentDeleted && (
                <span className="text-xs font-semibold text-slate-500">Original comment deleted</span>
              )}
            </div>
            <p className="mt-4 break-words leading-7 text-slate-700 [overflow-wrap:anywhere]">{item.excerpt}</p>
            <p className="mt-4 text-sm text-slate-500">
              On{" "}
              <Link href={item.conversationHref} className="font-bold text-sky-800 hover:underline">
                {item.post.title}
              </Link>
            </p>
            <ContextLinks ship={item.ship} site={item.site} />
            <Link
              href={item.conversationHref}
              className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-sky-800 hover:underline"
            >
              View conversation <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function ResponsesToMeList({ page }: { page: ActivityPage<ResponseToMeActivity> }) {
  if (page.items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
        <Reply className="mx-auto size-7 text-slate-400" aria-hidden="true" />
        <h2 className="mt-4 text-xl font-black text-slate-950">No responses yet.</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Replies to your comments and comments on your discussions will appear here.
        </p>
        <Button asChild className="mt-5">
          <Link href="/community">Browse community</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {page.items.map((item) => (
        <Card key={item.id}>
          <CardContent className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-amber-100 text-amber-900">{item.label}</Badge>
              <span className="text-xs font-semibold text-slate-500">{dateFormatter.format(item.createdAt)}</span>
            </div>
            <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-slate-600">From <AuthorIdentity author={item} /></p>
            <p className="mt-3 break-words leading-7 text-slate-700 [overflow-wrap:anywhere]">{item.excerpt}</p>
            <p className="mt-4 text-sm text-slate-500">
              On{" "}
              <Link href={item.conversationHref} className="font-bold text-sky-800 hover:underline">
                {item.post.title}
              </Link>
            </p>
            <ContextLinks ship={item.ship} site={item.site} />
            <Link
              href={item.conversationHref}
              className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-sky-800 hover:underline"
            >
              View response <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
