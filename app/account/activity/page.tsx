import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ActivityDashboard } from "@/components/account/activity-dashboard";
import {
  getMyComments,
  getMyDiscussions,
  getResponsesToMe,
  parseActivityCursor,
  parseActivityTab,
} from "@/lib/account-activity";
import { getViewer } from "@/lib/auth";

type ActivityPageProps = {
  searchParams: Promise<{
    tab?: string | string[];
    cursor?: string | string[];
  }>;
};

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My activity",
  description: "Review your published Warship Explorer discussions, comments, and responses.",
};

export default async function AccountActivityPage({ searchParams }: ActivityPageProps) {
  const [viewer, query] = await Promise.all([getViewer(), searchParams]);

  if (!viewer) redirect("/auth/login");

  const activeTab = parseActivityTab(query.tab);
  const cursor = parseActivityCursor(query.cursor);
  const hasCursor = cursor !== null;

  const discussions = activeTab === "discussions"
    ? await getMyDiscussions(viewer.id, cursor)
    : null;
  const comments = activeTab === "comments"
    ? await getMyComments(viewer.id, cursor)
    : null;
  const responses = activeTab === "responses"
    ? await getResponsesToMe(viewer.id, cursor)
    : null;

  return (
    <ActivityDashboard
      activeTab={activeTab}
      discussions={discussions}
      comments={comments}
      responses={responses}
      hasCursor={hasCursor}
    />
  );
}
