import Link from "next/link";
import { ArrowRight, MessageCircle, MessagesSquare, Pencil, Ship, MapPin, Reply } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type {
  ActivityPage,
  ActivityTab,
  MyCommentActivity,
  MyDiscussionActivity,
  ResponseToMeActivity,
} from "@/lib/account-activity";

const dateFormatter = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

type ActivityDashboardProps = {
  activeTab: ActivityTab;
  discussions: ActivityPage<MyDiscussionActivity> | null;
  comments: ActivityPage<MyCommentActivity> | null;
  responses: ActivityPage<ResponseToMeActivity> | null;
  hasCursor: boolean;
};

const tabs: Array<{ href: string; label: string; value: ActivityTab }> = [
  { href: "/account/activity?tab=discussions", label: "My Discussions", value: "discussions" },
  { href: "/account/activity?tab=comments", label: "My Comments", value: "comments" },
  { href: "/account/activity?tab=responses", label: "Responses to Me", value: "responses" },
];

function ContextLinks({
  ship,
  site,
}: Pick<MyDiscussionActivity, "ship" | "site">) {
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

function MyDiscussionsList({ page }: { page: ActivityPage<MyDiscussionActivity> }) {
  if (page.items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
        <MessagesSquare className="mx-auto size-7 text-slate-400" aria-hidden="true" />
        <h2 className="mt-4 text-xl font-black text-slate-950">You haven&apos;t started any discussions yet.</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">Ask a question or share useful knowledge with the community.</p>
        <Button asChild className="mt-5">
          <Link href="/community/posts/new">Start a discussion</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {page.items.map((item) => {
        const wasUpdated = item.updatedAt.getTime() > item.createdAt.getTime();
        const activityDate = wasUpdated ? item.updatedAt : item.createdAt;

        return (
          <Card key={item.id}>
            <CardContent className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>Discussion</Badge>
                <span className="text-xs font-semibold text-slate-500">
                  {wasUpdated ? "Updated" : "Created"} {dateFormatter.format(activityDate)}
                </span>
              </div>
              <h2 className="mt-4 break-words text-xl font-black tracking-tight text-slate-950 [overflow-wrap:anywhere]">
                <Link href={item.postHref} className="hover:text-sky-800 hover:underline">
                  {item.title}
                </Link>
              </h2>
              <p className="mt-3 break-words leading-7 text-slate-600 [overflow-wrap:anywhere]">{item.excerpt}</p>
              <ContextLinks ship={item.ship} site={item.site} />
              <div className="mt-5 flex flex-wrap gap-3">
                <Button asChild variant="outline">
                  <Link href={item.postHref}>
                    View post <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="ghost">
                  <Link href={item.editHref}>
                    <Pencil className="size-4" aria-hidden="true" />
                    Edit discussion
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function MyCommentsList({ page }: { page: ActivityPage<MyCommentActivity> }) {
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

function ResponsesToMeList({ page }: { page: ActivityPage<ResponseToMeActivity> }) {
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
            <p className="mt-4 text-sm font-semibold text-slate-600">From {item.authorName}</p>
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

export function ActivityDashboard({
  activeTab,
  discussions,
  comments,
  responses,
  hasCursor,
}: ActivityDashboardProps) {
  const page = activeTab === "discussions"
    ? discussions
    : activeTab === "comments"
      ? comments
      : responses;
  const nextCursor = page?.nextCursor ?? null;

  return (
    <div className="mx-auto max-w-4xl px-5 py-12 sm:py-16 lg:px-8">
      <header>
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-sky-800">Your account</p>
        <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">My activity</h1>
        <p className="mt-4 max-w-2xl leading-7 text-slate-600">
          Find your published discussions, comments you have shared, and responses from the Warship Explorer community.
        </p>
      </header>

      <nav className="mt-8 flex gap-2 overflow-x-auto border-b border-slate-200" aria-label="Activity sections">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.value;

          return (
            <Link
              key={tab.value}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-bold transition ${
                isActive
                  ? "border-sky-700 text-sky-800"
                  : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      <section className="mt-7" aria-label={tabs.find((tab) => tab.value === activeTab)?.label}>
        {activeTab === "discussions" && discussions && <MyDiscussionsList page={discussions} />}
        {activeTab === "comments" && comments && <MyCommentsList page={comments} />}
        {activeTab === "responses" && responses && <ResponsesToMeList page={responses} />}
      </section>

      {(hasCursor || nextCursor) && (
        <nav className="mt-8 flex flex-wrap items-center justify-between gap-3" aria-label="Activity pagination">
          {hasCursor ? (
            <Button asChild variant="outline">
              <Link href={`/account/activity?tab=${activeTab}`}>Back to newest</Link>
            </Button>
          ) : <span />}
          {nextCursor && (
            <Button asChild variant="outline">
              <Link href={`/account/activity?tab=${activeTab}&cursor=${encodeURIComponent(nextCursor)}`}>
                Older activity <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          )}
        </nav>
      )}
    </div>
  );
}
