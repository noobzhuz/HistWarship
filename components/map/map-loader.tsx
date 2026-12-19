"use client";

import dynamic from "next/dynamic";
import type { AtlasMapSite } from "@/lib/map-data";
import type { MapNavigationState } from "@/lib/map-navigation";
import { cn } from "@/lib/utils";

const AtlasMap = dynamic(() => import("@/components/map/atlas-map").then((module) => module.AtlasMap), {
  ssr: false,
  loading: () => <div className="grid h-full min-h-[430px] w-full place-items-center bg-slate-200 font-semibold text-slate-600">Loading atlas map...</div>,
});

type MapLoaderProps = {
  sites: AtlasMapSite[];
  compact?: boolean;
  hero?: boolean;
  selectedSiteSlug?: string;
  initialView?: MapNavigationState;
};

export function MapLoader({ sites, compact = false, hero = false, selectedSiteSlug, initialView }: MapLoaderProps) {
  return (
    <div
      className={cn(
        "w-full",
        compact
          ? "h-[430px]"
          : hero
            ? "h-[54svh] min-h-[430px] lg:h-full lg:min-h-[680px]"
            : "h-[calc(100vh-4rem)]",
      )}
    >
      <AtlasMap sites={sites} compact={compact} hero={hero} selectedSiteSlug={selectedSiteSlug} initialView={initialView} />
    </div>
  );
}
