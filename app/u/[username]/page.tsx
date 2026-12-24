import "@/components/collections/actions.css";
import { notFound, redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { validateUsername } from "@/lib/identity";
import { loadProfilePage } from "@/lib/profile-page";
import { prisma } from "@/lib/prisma";
import { ProfileView } from "@/components/account/profile-view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Community profile" };

export default async function Profile({ params, searchParams }: {
  params: Promise<{ username: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ username }, query, viewer] = await Promise.all([params, searchParams, getViewer()]);
  const parsed = validateUsername(username);
  if ("error" in parsed) notFound();
  if (username !== parsed.value) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) if (typeof value === "string") search.set(key, value);
    redirect("/u/" + parsed.value + (search.size ? "?" + search : ""));
  }
  const data = await loadProfilePage(prisma, username, viewer?.username ?? null, query);
  if (!data) notFound();
  return <ProfileView data={data} />;
}
