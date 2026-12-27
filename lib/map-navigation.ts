import type { MapFilter } from "./map-filters";

export function readBasemap(params: Pick<URLSearchParams, "getAll">) {
  const values = params.getAll("basemap");
  const value = values[0];
  return values.length === 1 && (value === "arcgis" || value === "osm") ? value : undefined;
}

export type MapNavigationState = {
  filter?: MapFilter;
  center: [number, number];
  zoom: number;
  selectedSiteSlug?: string;
};

type SearchValue = string | string[] | undefined;

const parseSingleNumber = (value: SearchValue) => {
  if (typeof value !== "string" || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export function parseMapNavigationState(query: {
  lat?: SearchValue;
  lng?: SearchValue;
  zoom?: SearchValue;
  site?: SearchValue;
}, minZoom: 0 | 1 = 1): MapNavigationState | null {
  const latitude = parseSingleNumber(query.lat);
  const longitude = parseSingleNumber(query.lng);
  const zoom = parseSingleNumber(query.zoom);

  if (
    latitude === null || longitude === null || zoom === null
    || latitude < -85 || latitude > 85
    || longitude < -180 || longitude > 180
    || zoom < minZoom || zoom > 18
  ) {
    return null;
  }

  return {
    center: [latitude, longitude],
    zoom,
    selectedSiteSlug: typeof query.site === "string" ? query.site : undefined,
  };
}

export function parseMapNavigationUrl(currentUrl: string): MapNavigationState | null {
  const url = new URL(currentUrl);

  return parseMapNavigationState({
    lat: url.searchParams.get("lat") ?? undefined,
    lng: url.searchParams.get("lng") ?? undefined,
    zoom: url.searchParams.get("zoom") ?? undefined,
    site: url.searchParams.get("site") ?? undefined,
  }, url.pathname.startsWith("/u/") && url.searchParams.get("tab") === "map" ? 0 : 1);
}

export function resolveInitialMapNavigationState(
  serverState: MapNavigationState | undefined,
  currentUrl: string,
) {
  return parseMapNavigationUrl(currentUrl) ?? serverState;
}

// Next can restore the original page props after a marker click updated
// history in place. A restored URL without a site also clears an old pin.
export function resolveMapSelection(
  sites: readonly { slug: string }[],
  serverSlug: string | undefined,
  currentUrl: string,
) {
  const restored = parseMapNavigationUrl(currentUrl);
  const slug = restored ? restored.selectedSiteSlug : serverSlug;
  return sites.some(site => site.slug === slug) ? slug : undefined;
}

export function updateMapNavigationUrl(
  currentUrl: string,
  state: MapNavigationState,
) {
  const url = new URL(currentUrl);
  url.searchParams.set("lat", state.center[0].toFixed(5));
  url.searchParams.set("lng", state.center[1].toFixed(5));
  url.searchParams.set("zoom", state.zoom.toFixed(2));

  if (state.filter && state.filter !== "all") url.searchParams.set("filter", state.filter);
  else url.searchParams.delete("filter");

  if (state.selectedSiteSlug) url.searchParams.set("site", state.selectedSiteSlug);
  else url.searchParams.delete("site");

  return `${url.pathname}${url.search}${url.hash}`;
}
