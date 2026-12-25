import "@/components/collections/actions.css";
import { notFound, redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { validateUsername } from "@/lib/identity";
import { loadProfilePage } from "@/lib/profile-page";
import { prisma } from "@/lib/prisma";
import { ProfileView } from "@/components/account/profile-view";
import { MapLoader } from "@/components/map/map-loader";
import { version } from "@/lib/collections/rules";
import { getMapSites } from "@/lib/map-data";
import { parseMapNavigationState } from "@/lib/map-navigation";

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
  if (data.tab === "map") {
    const { owner, preview, personal } = data;
    const full = query.full === "1";
    const catalog = await getMapSites();
    const sites = owner ? catalog : catalog.filter(site => Object.hasOwn(personal.publicMarks ?? {}, site.id));
    const selectedSiteSlug = sites.find(site => site.slug === query.site)?.slug;
    const view = parseMapNavigationState(query, 0);
    const account = viewer && !preview ? version(viewer.id) : "";
    const map = <MapLoader key={[username, owner, preview, full, account].join("-")}
      profile={{ username, owner, preview, full, publicMarks: personal.publicMarks }}
      account={account} sites={sites} selectedSiteSlug={selectedSiteSlug}
      initialView={view ? { ...view, selectedSiteSlug } : undefined} />;
    return full ? map : <ProfileView data={data}>{map}</ProfileView>;
  }
  return <ProfileView data={data} />;
}
