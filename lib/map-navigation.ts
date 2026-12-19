export type MapNavigationState = {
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
}): MapNavigationState | null {
  const latitude = parseSingleNumber(query.lat);
  const longitude = parseSingleNumber(query.lng);
  const zoom = parseSingleNumber(query.zoom);

  if (
    latitude === null || longitude === null || zoom === null
    || latitude < -85 || latitude > 85
    || longitude < -180 || longitude > 180
    || zoom < 1 || zoom > 18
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
  });
}

export function resolveInitialMapNavigationState(
  serverState: MapNavigationState | undefined,
  currentUrl: string,
) {
  return parseMapNavigationUrl(currentUrl) ?? serverState;
}

export function updateMapNavigationUrl(
  currentUrl: string,
  state: MapNavigationState,
) {
  const url = new URL(currentUrl);
  url.searchParams.set("lat", state.center[0].toFixed(5));
  url.searchParams.set("lng", state.center[1].toFixed(5));
  url.searchParams.set("zoom", state.zoom.toFixed(2));

  if (state.selectedSiteSlug) url.searchParams.set("site", state.selectedSiteSlug);
  else url.searchParams.delete("site");

  return `${url.pathname}${url.search}${url.hash}`;
}
