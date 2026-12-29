"use client";

import { MuseumPopup } from "./museum-popup";
import type { ProfileMap } from "./map-loader";
import L from "leaflet";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, Marker, Tooltip, useMap, useMapEvents } from "react-leaflet";

import { clusterProjectedItems, selectCollisionFreeLabels } from "@/lib/map-layout";
import { Floating, MapFilters, MapLegend } from "./map-controls";
import { BasemapControl } from "./basemap-control";
import { groupSites, readFilter, type MapFilter } from "@/lib/map-filters";
import { markerStyle } from "@/lib/map-markers";
import type { MapMarks } from "@/lib/collections/states";
import {
  parseMapNavigationUrl,
  resolveInitialMapNavigationState,
  resolveMapSelection,
  updateMapNavigationUrl,
  type MapNavigationState,
} from "@/lib/map-navigation";
import type { AtlasMapSite } from "@/lib/map-data";
import { cn } from "@/lib/utils";

const poiIcon = L.divIcon({
  className: "atlas-marker",
  html: '<svg aria-hidden="true" viewBox="0 0 32 44" xmlns="http://www.w3.org/2000/svg"><path d="M16 1.5C8.27 1.5 2 7.77 2 15.5 2 26 16 42.5 16 42.5S30 26 30 15.5C30 7.77 23.73 1.5 16 1.5Z" fill="#fbbf24" stroke="#ffffff" stroke-width="3"/><circle cx="16" cy="15.5" r="5.5" fill="#0f172a"/></svg>',
  iconSize: [32, 44],
  iconAnchor: [16, 44],
  popupAnchor: [0, -40],
});

function personalIcons(marks: MapMarks) {
  const icons = new Map<string, { icon: L.DivIcon; label: string; anchorX: number; labelOffset: number }>();
  const styles = new Map<string, L.DivIcon>();
  for (const [id, state] of Object.entries(marks)) {
    const style = markerStyle(state);
    if (!style) continue;
    const { label, svg, anchorX, labelOffset } = style;
    const icon = styles.get(label) ?? L.divIcon({
      className: "atlas-personal-marker", html: svg,
      iconSize: [44, 44], iconAnchor: [anchorX, 40], popupAnchor: [0, -40],
    });
    styles.set(label, icon);
    icons.set(id, { icon, label, anchorX, labelOffset });
  }
  return icons;
}

const discreteSequenceGapMs = 120;
const discretePixelThreshold = 40;
const discreteWheelZoomScale = 0.001;
const discreteWheelDecay = 0.55;
const discreteWheelStopThreshold = 0.5;
const discreteWheelMaxDelta = 240;
const discreteWheelMaxZoomPerFrame = 0.16;
const siteLabelZoom = 5;
const sliderMaxZoom = 18;
const sliderZoomStep = 0.1;
const mapZoomSnap = 0.01;

const getClusterDistance = (zoom: number) => {
  if (zoom < 4) return 72;
  if (zoom < 6) return 58;
  if (zoom < 8) return 44;
  return 0;
};

const createClusterIcon = (count: number) => L.divIcon({
  className: "atlas-cluster-marker",
  html: `<span aria-hidden="true">${count}</span>`,
  iconSize: [42, 42],
  iconAnchor: [21, 21],
});

function getSiteBounds(sites: AtlasMapSite[]) {
  if (sites.length === 0) return undefined;

  return L.latLngBounds(sites.map((site) => site.coordinates));
}

function formatSiteLocation(site: AtlasMapSite) {
  return [site.city, site.region, site.country].filter(Boolean).join(", ");
}

function fitGlobalView(map: L.Map, sites: AtlasMapSite[], animate?: boolean) {
  const siteBounds = getSiteBounds(sites);
  if (!siteBounds) return;

  map.fitBounds(siteBounds, {
    animate,
    paddingTopLeft: [40, 40],
    paddingBottomRight: [40, 40],
    maxZoom: 3,
  });
}

function MapController({
  profile,
  sites,
  selectedSiteSlug,
  initialView,
  onInitialViewReady,
}: {
  sites: AtlasMapSite[];
  selectedSiteSlug?: string;
  initialView?: MapNavigationState;
  onInitialViewReady: () => void;
  profile: boolean;
}) {
  const map = useMap();
  const initializedRef = useRef(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const isInitialView = !initializedRef.current;
      initializedRef.current = true;
      map.invalidateSize();
      const selectedSite = sites.find((site) => site.slug === selectedSiteSlug);
      const restoredView = resolveInitialMapNavigationState(initialView, window.location.href);

      if (isInitialView && restoredView) {
        map.setView(restoredView.center, restoredView.zoom, { animate: false });
        onInitialViewReady();
      } else if (profile) {
        // Profile maps fit once after the permitted markers are ready.
        if (isInitialView) onInitialViewReady();
      } else if (selectedSite) {
        if (isInitialView) map.once("moveend", onInitialViewReady);
        map.flyTo(selectedSite.coordinates, 7, { duration: 1.1 });
      } else if (isInitialView) {
        map.once("moveend", onInitialViewReady);
        fitGlobalView(map, sites, false);
      }
    }, 0);

    return () => window.clearTimeout(timeout);
  }, [initialView, map, onInitialViewReady, profile, selectedSiteSlug, sites]);

  return null;
}

function InputAwareWheelZoom() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    let lastDiscreteEventAt = -Infinity;
    let wheelDelta = 0;
    let cursorPoint: L.Point | undefined;
    let animationFrame: number | undefined;
    let previousFrameAt: number | undefined;

    const animateWheelZoom = (now: number) => {
      const elapsedFrames = previousFrameAt === undefined ? 1 : Math.min((now - previousFrameAt) / (1000 / 60), 4);
      previousFrameAt = now;

      const scaledFrameDelta = wheelDelta * discreteWheelZoomScale * elapsedFrames;
      const frameDelta = Math.max(-discreteWheelMaxZoomPerFrame, Math.min(discreteWheelMaxZoomPerFrame, scaledFrameDelta));
      const currentZoom = map.getZoom();
      const targetZoom = Math.min(map.getMaxZoom(), Math.max(map.getMinZoom(), currentZoom - frameDelta));

      if (cursorPoint && targetZoom !== currentZoom) {
        map.setZoomAround(cursorPoint, targetZoom, { animate: false });
      }

      wheelDelta *= Math.pow(discreteWheelDecay, elapsedFrames);

      if (Math.abs(wheelDelta) >= discreteWheelStopThreshold && targetZoom !== currentZoom) {
        animationFrame = window.requestAnimationFrame(animateWheelZoom);
      } else {
        wheelDelta = 0;
        animationFrame = undefined;
        previousFrameAt = undefined;
      }
    };

    const handleWheel = (event: WheelEvent) => {
      if (event.target instanceof Element && event.target.closest(".atlas-zoom-slider-control, [data-map-control]")) return;

      const now = performance.now();
      if (!event.deltaY) return;

      const hasDiscreteDelta = event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL || Math.abs(event.deltaY) >= discretePixelThreshold;
      const continuesDiscreteSequence = now - lastDiscreteEventAt < discreteSequenceGapMs;

      if (!hasDiscreteDelta && !continuesDiscreteSequence) return;

      event.preventDefault();
      event.stopImmediatePropagation();
      lastDiscreteEventAt = now;

      const deltaModeScale = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 20 : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? 60 : 1;
      const normalizedDelta = event.deltaY * deltaModeScale;
      wheelDelta += Math.max(-discreteWheelMaxDelta, Math.min(discreteWheelMaxDelta, normalizedDelta));
      cursorPoint = map.mouseEventToContainerPoint(event);

      if (animationFrame === undefined) {
        animationFrame = window.requestAnimationFrame(animateWheelZoom);
      }
    };

    container.addEventListener("wheel", handleWheel, { capture: true, passive: false });

    return () => {
      container.removeEventListener("wheel", handleWheel, { capture: true });
      if (animationFrame !== undefined) window.cancelAnimationFrame(animationFrame);
    };
  }, [map]);

  return null;
}

function ZoomSliderControl({ zoom }: { zoom: number }) {
  const map = useMap();
  const controlRef = useRef<HTMLDivElement>(null);
  const [sliderZoom, setSliderZoom] = useState(zoom);
  const draggingRef = useRef(false);
  const minZoom = map.getMinZoom();
  const maxZoom = Math.max(sliderMaxZoom, Math.ceil(zoom));
  const zoomPercent = Math.round(100 + (sliderZoom - minZoom) * 25);

  useEffect(() => {
    if (!draggingRef.current) setSliderZoom(zoom);
  }, [zoom]);

  useEffect(() => {
    const control = controlRef.current;
    if (!control) return;

    L.DomEvent.disableClickPropagation(control);
    L.DomEvent.disableScrollPropagation(control);
    return () => { L.DomEvent.off(control); };
  }, []);

  return (
    <div ref={controlRef} className="atlas-zoom-slider-control absolute left-14 top-3 z-[800] flex flex-col items-center rounded-xl bg-white px-2 py-3 shadow-lg">
      <output className="mb-2 min-w-12 rounded-md bg-slate-100 px-1.5 py-1 text-center text-xs font-bold tabular-nums text-slate-700">
        {`${zoomPercent}%`}
      </output>
      <input
        aria-label={`Map zoom ${zoomPercent}%`}
        type="range"
        min={minZoom}
        max={maxZoom}
        step={sliderZoomStep}
        value={Math.min(maxZoom, Math.max(minZoom, sliderZoom))}
        onPointerDown={() => { draggingRef.current = true; }}
        onPointerUp={() => { draggingRef.current = false; }}
        onPointerCancel={() => { draggingRef.current = false; }}
        onChange={(event) => {
          const nextZoom = Number(event.currentTarget.value);
          setSliderZoom(nextZoom);
          map.setZoom(nextZoom, { animate: false });
        }}
        className="atlas-zoom-slider"
      />
    </div>
  );
}

type SiteMarkerProps = {
  site: AtlasMapSite;
  personal?: { icon: L.DivIcon; label: string; labelOffset: number };
  showLabel: boolean;
  pinnedSiteSlug?: string;
  onPin: (siteSlug: string) => void;
};

function SiteMarker({ site, personal, showLabel, pinnedSiteSlug, onPin }: SiteMarkerProps) {
  const markerRef = useRef<L.Marker>(null);
  const [showHint, setShowHint] = useState(false);
  const isPinned = pinnedSiteSlug === site.slug;
  const label = personal ? `${site.name}, ${personal.label}` : site.name;

  // Leaflet 1.9 leaves focus handlers behind when a hover tooltip is unbound.
  // Own the focus listeners for the marker's lifetime, even while a popup hides its hint.
  useEffect(() => {
    const icon = markerRef.current?.getElement();
    if (!icon) return;
    const show = () => setShowHint(true);
    const hide = () => setShowHint(false);
    icon.addEventListener("focus", show);
    icon.addEventListener("blur", hide);
    return () => {
      icon.removeEventListener("focus", show);
      icon.removeEventListener("blur", hide);
    };
  }, []);

  // Leaflet's DivIcon reuses its element on setIcon and ignores the alt option.
  useEffect(() => {
    markerRef.current?.getElement()?.setAttribute("aria-label", label);
  }, [label]);

  return (
    <Marker
      ref={markerRef}
      position={site.coordinates}
      icon={personal?.icon ?? poiIcon}
      bubblingMouseEvents={false}
      zIndexOffset={isPinned ? 200000 : personal ? 100000 : 0}
      eventHandlers={{
        mouseover: () => setShowHint(true),
        mouseout: () => setShowHint(false),
        tooltipclose: () => markerRef.current?.getElement()?.removeAttribute("aria-describedby"),
        click: () => onPin(site.slug),
        keydown: event => {
          if (event.originalEvent.key === "Enter" || event.originalEvent.key === " ") {
            event.originalEvent.preventDefault();
            onPin(site.slug);
          }
        },
      }}
    >
      {/* Leaflet portals must own elements, since translation can replace their text nodes. */}
      {showLabel && (
        <Tooltip key={personal?.labelOffset ?? 16} permanent interactive={false} direction="right"
          offset={[personal?.labelOffset ?? 16, -22]} opacity={1} className="atlas-site-label">
          <span>{site.name}</span>
        </Tooltip>
      )}
      {showHint && !showLabel && !pinnedSiteSlug && <Tooltip permanent direction="top" offset={[0, -38]}>
        <strong>{site.name}</strong><br /><span>{formatSiteLocation(site)}</span>
      </Tooltip>}
    </Marker>
  );
}

function ClusterMarker({ sites, position }: { sites: AtlasMapSite[]; position: L.LatLngExpression }) {
  const map = useMap();

  return (
    <Marker
      position={position}
      icon={createClusterIcon(sites.length)}
      title={`${sites.length} museum sites. Zoom in to explore.`}
      alt={`${sites.length} museum sites`}
      bubblingMouseEvents={false}
      eventHandlers={{
        click: () => {
          map.fitBounds(L.latLngBounds(sites.map((site) => site.coordinates)), {
            animate: true,
            padding: [48, 48],
            maxZoom: Math.min(10, Math.max(map.getZoom() + 2, 6)),
          });
        },
      }}
    >
      <Tooltip direction="top" offset={[0, -18]}>
        <span>{`${sites.length} museum sites — select to zoom in`}</span>
      </Tooltip>
    </Marker>
  );
}

function fitResults(map: L.Map, sites: AtlasMapSite[], filter: MapFilter) {
  if (filter === "all") return fitGlobalView(map, sites);
  const bounds = getSiteBounds(sites);
  if (!bounds) return;
  map.fitBounds(bounds, {
    paddingTopLeft: [map.getSize().x < 600 ? 48 : 130, 112],
    paddingBottomRight: [48, 92],
    maxZoom: sites.length === 1 ? 10 : 14,
    animate: false,
  });
}

function MapHistorySync({
  filter,
  onRestoreFilter,
  selectedSiteSlug,
  sites,
  onRestoreSelection,
  enabled,
}: {
  selectedSiteSlug?: string;
  sites: AtlasMapSite[];
  filter: MapFilter;
  onRestoreFilter: (filter: MapFilter) => void;
  onRestoreSelection: (slug?: string) => void;
  enabled: boolean;
}) {
  const map = useMap();
  const restoring = useRef(false);
  const writeState = useCallback(() => {
    if (restoring.current) return;
    const center = map.getCenter();
    const nextUrl = updateMapNavigationUrl(window.location.href, {
      filter,
      center: [center.lat, center.lng],
      zoom: map.getZoom(),
      selectedSiteSlug,
    });
    window.history.replaceState(window.history.state, "", nextUrl);
  }, [filter, map, selectedSiteSlug]);

  useMapEvents({
    moveend: () => { if (enabled) writeState(); },
    zoomend: () => { if (enabled) writeState(); },
  });

  useEffect(() => {
    if (enabled) writeState();
  }, [enabled, writeState]);

  useEffect(() => {
    const restoreFromHistory = () => {
      const state = parseMapNavigationUrl(window.location.href);

      if (!state) return;
      // setView emits synchronous move/zoom events with the previous pin.
      restoring.current = true;
      try {
        map.setView(state.center, state.zoom, { animate: false });
        onRestoreFilter(readFilter(window.location.href));
        onRestoreSelection(resolveMapSelection(sites, undefined, window.location.href));
      } finally {
        restoring.current = false;
      }
    };

    window.addEventListener("popstate", restoreFromHistory);
    return () => window.removeEventListener("popstate", restoreFromHistory);
  }, [map, onRestoreFilter, onRestoreSelection, sites]);

  return null;
}

type MarkStatus = "guest" | "loading" | "ready" | "error";

function MapContents({
  profile,
  account,
  status,
  sites,
  marks,
  compact,
  selectedSiteSlug,
  initialView,
  syncNavigation,
}: {
  sites: AtlasMapSite[];
  marks: MapMarks;
  account: string;
  status: MarkStatus;
  compact: boolean;
  selectedSiteSlug?: string;
  initialView?: MapNavigationState;
  syncNavigation: boolean;
  profile?: ProfileMap;
}) {
  const map = useMap();
  useEffect(() => {
    const credits = map.attributionControl?.getContainer();
    if (!credits) return;
    const observer = new ResizeObserver(() => {
      map.getContainer().style.setProperty("--atlas-credits", credits.offsetHeight + "px");
    });
    observer.observe(credits);
    return () => observer.disconnect();
  }, [map]);
  const icons = useMemo(() => personalIcons(marks), [marks]);
  const [zoom, setZoom] = useState(map.getZoom());
  const [, setViewRevision] = useState(0);
  const readSelection = useCallback(() => syncNavigation
    ? resolveMapSelection(sites, selectedSiteSlug, window.location.href)
    : selectedSiteSlug, [sites, selectedSiteSlug, syncNavigation]);
  const [pinnedSiteSlug, setPinnedSiteSlug] = useState(readSelection);
  const [initialViewReady, setInitialViewReady] = useState(false);
  const personal = syncNavigation && status !== "guest";
  const [requested, setRequested] = useState<MapFilter>(() => personal ? readFilter(window.location.href) : "all");
  const filter = profile ? (requested === "all" ? "marked" : requested)
    : personal && status !== "error" ? requested : "all";
  const groups = useMemo(() => groupSites(sites, personal ? marks : {}), [sites, marks, personal]);
  const results = groups[filter];
  const waiting = filter !== "all" && (status === "loading" || (!!profile && status === "error"));
  const [needsFit, setNeedsFit] = useState(() =>
    filter !== "all" && !resolveInitialMapNavigationState(initialView, window.location.href));
  const [fitDelayed, setFitDelayed] = useState(false);
  useEffect(() => {
    if (!needsFit || !waiting) return;
    // A slow collection response must not leave the entire map blank.
    const timer = window.setTimeout(() => setFitDelayed(true), 1500);
    return () => window.clearTimeout(timer);
  }, [needsFit, waiting]);

  useMapEvents({
    zoom: () => setZoom(map.getZoom()),
    moveend: () => setViewRevision((revision) => revision + 1),
    click: () => setPinnedSiteSlug(undefined),
  });

  useEffect(() => {
    if (!needsFit || !initialViewReady || waiting) return;
    const target = results.find(site => site.slug === selectedSiteSlug);
    if (profile && target) map.setView(target.coordinates, 7, { animate: false });
    else if (!target) fitResults(map, results, filter);
    setNeedsFit(false);
  }, [needsFit, initialViewReady, waiting, map, results, filter, selectedSiteSlug, profile]);

  useEffect(() => {
    if (!waiting && pinnedSiteSlug && !results.some(site => site.slug === pinnedSiteSlug)) {
      setPinnedSiteSlug(undefined);
    }
  }, [results, waiting, pinnedSiteSlug]);

  function choose(next: MapFilter) {
    if (next === filter) return;
    // Save the prior view as a history entry. The normal map sync replaces
    // only the new entry as Leaflet settles, without a route request.
    window.history.pushState(window.history.state, "", window.location.href);
    setNeedsFit(false);
    setRequested(next);
    if (!groups[next].some(site => site.slug === pinnedSiteSlug)) setPinnedSiteSlug(undefined);
    fitResults(map, groups[next], next);
  }

  const restoreFilter = useCallback((next: MapFilter) => {
    setNeedsFit(false);
    setRequested(personal ? next : "all");
  }, [personal]);

  useEffect(() => {
    setPinnedSiteSlug(readSelection());
  }, [readSelection]);

  const unpinSite = useCallback(() => setPinnedSiteSlug(undefined), []);
  const selected = results.find(site => site.slug === pinnedSiteSlug);
  const markInitialViewReady = useCallback(() => setInitialViewReady(true), []);

  const markerGroups = (() => {
    const projectedSites = results.map((site) => {
      const point = map.latLngToContainerPoint(site.coordinates);
      return { item: site, x: point.x, y: point.y, personal: icons.has(site.id) };
    });

    return clusterProjectedItems(projectedSites, getClusterDistance(zoom), pinnedSiteSlug)
      .map((group) => ({
        sites: group.items,
        position: map.containerPointToLatLng([group.x, group.y]),
      }));
  })();

  const visibleLabelSlugs = (() => {
    if (zoom < siteLabelZoom) return new Set<string>();
    const size = map.getSize();
    const candidates = markerGroups.flatMap((group) => {
      if (group.sites.length !== 1) return [];
      const site = group.sites[0];
      const point = map.latLngToContainerPoint(site.coordinates);
      return [{ slug: site.slug, name: site.name, x: point.x, y: point.y, personal: icons.get(site.id) }];
    });

    return selectCollisionFreeLabels(candidates, { width: size.x, height: size.y }, pinnedSiteSlug);
  })();

  return (
    <>
      <MapController
        profile={!!profile}
        sites={sites}
        selectedSiteSlug={selectedSiteSlug}
        initialView={initialView}
        onInitialViewReady={markInitialViewReady}
      />
      {syncNavigation && (
        <MapHistorySync
          filter={filter}
          onRestoreFilter={restoreFilter}
          selectedSiteSlug={pinnedSiteSlug}
          sites={sites}
          onRestoreSelection={setPinnedSiteSlug}
          enabled={initialViewReady && !needsFit && !waiting}
        />
      )}
      {!compact && <InputAwareWheelZoom />}
      {!compact && (!profile || profile.full) && <ZoomSliderControl zoom={zoom} />}
      {personal && <MapFilters profile={profile} filter={filter} groups={groups} status={status} choose={choose} />}
      <Floating className="atlas-toolbar right-3 flex items-center gap-2 whitespace-nowrap">
        {syncNavigation && <MapLegend profile={!!profile} personal={personal} pin={String(poiIcon.options.html)}
          cluster={String(createClusterIcon(3).options.html)} />}
        {initialViewReady && (!needsFit || fitDelayed || status === "error") && <BasemapControl />}
        {!compact && <ResetViewControl sites={results} filter={filter} />}
      </Floating>
      {markerGroups.map((group) => group.sites.length > 1 ? (
        <ClusterMarker
          key={group.sites.map((site) => site.id).join(":")}
          sites={group.sites}
          position={group.position}
        />
      ) : (
        <SiteMarker
          key={group.sites[0].id}
          site={group.sites[0]}
          personal={icons.get(group.sites[0].id)}
          showLabel={visibleLabelSlugs.has(group.sites[0].slug)}
          pinnedSiteSlug={pinnedSiteSlug}
          onPin={setPinnedSiteSlug}
        />
      ))}
      {selected && <MuseumPopup key={selected.id} site={selected} account={account} profile={profile}
        status={profile && !account ? "guest" : status} close={unpinSite} />}
    </>
  );
}

function ResetViewControl({ sites, filter }: { sites: AtlasMapSite[]; filter: MapFilter }) {
  const map = useMap();

  return (
    <button
      type="button"
      onClick={() => fitResults(map, sites, filter)}
      className="atlas-reset min-h-11 rounded-full bg-white px-4 max-[360px]:px-2 text-sm font-bold text-slate-800 shadow-lg hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
    >
      Reset view
    </button>
  );
}

type AtlasMapProps = {
  profile?: ProfileMap;
  sites: AtlasMapSite[];
  marks: MapMarks;
  account: string;
  status: MarkStatus;
  compact?: boolean;
  hero?: boolean;
  selectedSiteSlug?: string;
  initialView?: MapNavigationState;
};

export function AtlasMap({ account, profile, sites, marks, status, compact = false, hero = false, selectedSiteSlug, initialView }: AtlasMapProps) {
  const [returnSite] = useState(() => {
    if (!hero) return;
    const slug = new URL(window.location.href).searchParams.get("site");
    return sites.find(site => site.slug === slug)?.slug;
  });
  useEffect(() => {
    if (returnSite && window.matchMedia("(max-width: 1023px)").matches) document.querySelector(".atlas-map-hero")?.scrollIntoView({ block: "center" });
  }, [returnSite]);
  return (
    <MapContainer
      center={initialView?.center ?? [35, 5]}
      zoom={initialView?.zoom ?? (compact ? 2 : 3)}
      minZoom={profile ? 0 : 1}
      maxZoom={sliderMaxZoom}
      maxBounds={[[-85, -190], [85, 190]]}
      maxBoundsViscosity={0.8}
      scrollWheelZoom={!compact}
      zoomSnap={mapZoomSnap}
      zoomDelta={0.25}
      wheelPxPerZoomLevel={240}
      className={cn("z-0 w-full", profile ? "atlas-profile h-full" : compact ? "h-[430px] rounded-3xl" : hero ? "atlas-map-hero h-[54svh] min-h-[430px] lg:h-full lg:min-h-[680px]" : "h-[calc(100vh-4rem)]")}
    >
      <MapContents
        profile={profile}
        account={account}
        status={status}
        sites={sites}
        marks={marks}
        compact={compact}
        selectedSiteSlug={selectedSiteSlug ?? returnSite}
        initialView={initialView}
        syncNavigation={!compact && !hero}
      />
    </MapContainer>
  );
}
