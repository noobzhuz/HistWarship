import { Suspense } from "react";

import {
  CommunityPreviewFallback,
  CommunityPreviewStream,
} from "@/components/home/community-preview";
import { MapHero } from "@/components/home/map-hero";
import { getDiscoveryShips } from "@/lib/home-data";
import { getMapSites } from "@/lib/map-data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [mapSites, discoveryShips] = await Promise.all([
    getMapSites(),
    getDiscoveryShips(),
  ]);

  return (
    <>
      <MapHero sites={mapSites} discoveryShips={discoveryShips} />
      <Suspense fallback={<CommunityPreviewFallback />}>
        <CommunityPreviewStream />
      </Suspense>
    </>
  );
}
