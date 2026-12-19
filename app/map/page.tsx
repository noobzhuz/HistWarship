import type { Metadata } from "next";

import { MapLoader } from "@/components/map/map-loader";
import { getMapSites } from "@/lib/map-data";
import { parseMapNavigationState } from "@/lib/map-navigation";

export const metadata: Metadata = { title: "World Map" };
export const dynamic = "force-dynamic";

type MapPageProps = { searchParams: Promise<{
  site?: string | string[];
  lat?: string | string[];
  lng?: string | string[];
  zoom?: string | string[];
}> };

export default async function MapPage({ searchParams }: MapPageProps) {
  const [mapSites, query] = await Promise.all([getMapSites(), searchParams]);
  const requestedSiteSlug = typeof query.site === "string" ? query.site : undefined;
  const selectedSiteSlug = mapSites.some((site) => site.slug === requestedSiteSlug)
    ? requestedSiteSlug
    : undefined;
  const parsedView = parseMapNavigationState(query);
  const initialView = parsedView
    ? { ...parsedView, selectedSiteSlug }
    : undefined;

  return <MapLoader sites={mapSites} selectedSiteSlug={selectedSiteSlug} initialView={initialView} />;
}
