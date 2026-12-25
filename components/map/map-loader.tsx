"use client";

import dynamic from "next/dynamic";
import { ArrowLeft, Maximize2 } from "lucide-react";
import type { MapMarks } from "@/lib/collections/states";
import { useMapMarks } from "./use-map-marks";
import type { AtlasMapSite } from "@/lib/map-data";
import type { MapNavigationState } from "@/lib/map-navigation";
import { cn } from "@/lib/utils";

const AtlasMap = dynamic(() => import("@/components/map/atlas-map").then((module) => module.AtlasMap), {
  ssr: false,
  loading: () => <div className="grid h-full min-h-[430px] w-full place-items-center bg-slate-200 font-semibold text-slate-600">Loading atlas map...</div>,
});

export type ProfileMap = {
  username: string;
  owner: boolean;
  preview: boolean;
  full: boolean;
  publicMarks?: MapMarks;
};

type MapLoaderProps = {
  profile?: ProfileMap;
  account: string;
  sites: AtlasMapSite[];
  compact?: boolean;
  hero?: boolean;
  selectedSiteSlug?: string;
  initialView?: MapNavigationState;
};

function ProfileMapHeader({ username, owner, preview, full }: ProfileMap) {
  function switchView() {
    // Leaflet keeps the current filter, selection and bounds in browser history.
    const url = new URL(location.href);
    if (full) url.searchParams.delete("full");
    else url.searchParams.set("full", "1");
    url.hash = full ? "personal-map" : "";
    location.assign(url);
  }
  const Icon = full ? ArrowLeft : Maximize2;
  return <div id="personal-map" className={cn("flex h-14 scroll-mt-16 items-center justify-between gap-2", full && "bg-white px-4")}>
    <h2 className="min-w-0 text-xl font-extrabold tracking-tight text-slate-950">
      {owner ? "My Map" : "Map"}{preview && <span className="ml-1 text-xs text-sky-800 sm:hidden">Preview</span>}
      {!owner && <span className="block truncate text-xs font-semibold text-slate-600 sm:ml-2 sm:inline sm:text-sm">@{username}</span>}
      {preview && <span className="ml-2 text-xs text-sky-800 max-sm:hidden">Public preview</span>}
    </h2>
    <button type="button" onClick={switchView}
      className="flex min-h-10 shrink-0 items-center gap-2 rounded-full bg-slate-900 px-3 text-xs font-bold text-white hover:bg-slate-700 sm:px-4 sm:text-sm">
      <Icon size={15}/>{full ? "Back to profile" : "View full map"}
    </button>
  </div>;
}

export function MapLoader({ account, sites, profile, compact = false, hero = false, selectedSiteSlug, initialView }: MapLoaderProps) {
  const shared = !!profile && !profile.owner;
  const { marks, status: overlayStatus, rechecking } = useMapMarks(account, profile?.publicMarks);
  if (shared && (!profile.publicMarks || rechecking)) {
    return <div role="status" className="grid min-h-[430px] place-items-center">Loading atlas map...</div>;
  }
  const status = shared ? "ready" : overlayStatus;
  const map = (
    <div
      className={cn(
        "w-full",
        profile ? (profile.full ? "h-[calc(100dvh-7.5rem)]" : "h-[clamp(430px,61svh,520px)] overflow-hidden rounded-2xl ring-1 ring-slate-200")
          : compact
          ? "h-[430px]"
          : hero
            ? "h-[54svh] min-h-[430px] lg:h-full lg:min-h-[680px]"
            : "h-[calc(100vh-4rem)]",
      )}
    >
      <AtlasMap account={account} profile={profile} key={hero ? "home" : account} status={status} sites={sites} marks={marks} compact={compact} hero={hero} selectedSiteSlug={selectedSiteSlug} initialView={initialView} />
    </div>
  );
  return profile ? <div><ProfileMapHeader {...profile} />{map}</div> : map;
}
