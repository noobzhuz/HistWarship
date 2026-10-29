import type { Metadata } from "next";

import { MapLoader } from "@/components/map/map-loader";
import { getMapSites } from "@/lib/map-data";

export const metadata: Metadata = { title: "World Map" };
export const dynamic = "force-dynamic";

type MapPageProps = {
  searchParams: Promise<{ site?: string | string[] }>;
};

export default async function MapPage({ searchParams }: MapPageProps) {
  const [mapSites, query] = await Promise.all([getMapSites(), searchParams]);
  const requestedSiteSlug = typeof query.site === "string" ? query.site : undefined;
  const selectedSiteSlug = mapSites.some((site) => site.slug === requestedSiteSlug)
    ? requestedSiteSlug
    : undefined;

  return <MapLoader sites={mapSites} selectedSiteSlug={selectedSiteSlug} />;
}
