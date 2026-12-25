import { Suspense } from "react";

import {
  CommunityPreviewFallback,
  CommunityPreviewStream,
} from "@/components/home/community-preview";
import { MapHero } from "@/components/home/map-hero";
import { getViewer } from "@/lib/auth";
import { version } from "@/lib/collections/rules";
import { getDiscoveryShips } from "@/lib/home-data";
import { getMapSites } from "@/lib/map-data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [mapSites, discoveryShips, viewer] = await Promise.all([
    getMapSites(),
    getDiscoveryShips(),
    getViewer(),
  ]);

  return (
    <>
      <MapHero sites={mapSites} discoveryShips={discoveryShips} account={viewer ? version(viewer.id) : ""} />
      <Suspense fallback={<CommunityPreviewFallback />}>
        <CommunityPreviewStream />
      </Suspense>
    </>
  );
}
