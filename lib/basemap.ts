export type Provider = "osm" | "arcgis";
export type BasemapMode = "auto" | Provider;
export type BasemapAttempt = {
  mode: BasemapMode;
  provider: Provider;
  alternate?: Provider;
};

export const preferenceKey = "warship.basemap";
export const fallbackKey = "warship.basemap.fallback";

export function startBasemap(
  preference: string | null, remembered: boolean, hasArcGIS: boolean, override?: Provider,
): BasemapAttempt {
  const requested = override ?? preference;
  if (requested === "osm" || (requested === "arcgis" && hasArcGIS)) {
    return { mode: requested, provider: requested };
  }
  if (!hasArcGIS) return { mode: "auto", provider: "osm" };
  return remembered
    ? { mode: "auto", provider: "arcgis", alternate: "osm" }
    : { mode: "auto", provider: "osm", alternate: "arcgis" };
}

export const tileTimeout = 5000;
export const tileGrace = 8000;

// Areas are in native grid pixels. Missing and stalled tiles remain in the
// denominator even when there have been no Leaflet events for the viewport.
export function tileHealth(expected: number, loaded: number, failed: number, elapsed: number) {
  if (expected > 0 && loaded >= expected * 0.9) return "ready";
  if (expected > 0 && failed >= expected * 0.5) return "failed";
  if (elapsed >= tileGrace || (elapsed >= tileTimeout && (!expected || loaded < expected * 0.8))) return "failed";
  return "waiting";
}

export type TileViewport = {
  zoom: number; size: number; left: number; right: number; top: number; bottom: number;
};

// tileloadstart supplies the original display coordinate, even for copies
// whose wrapped network URL is identical. Only latitude is clipped to the world.
export function tileArea(view: TileViewport, coords: { x: number; y: number; z: number }) {
  if (coords.z !== view.zoom) return 0;
  const x = coords.x * view.size, y = coords.y * view.size;
  const width = Math.min(x + view.size, view.right) - Math.max(x, view.left);
  const height = Math.min(y + view.size, view.bottom) - Math.max(y, view.top);
  return Math.max(0, width) * Math.max(0, height);
}

export function restrictionUntil(status: number, retryAfter: string | null, now: number) {
  if (status !== 403 && status !== 429) return 0;
  if (retryAfter) {
    const time = /^\d+$/.test(retryAfter) ? now + Number(retryAfter) * 1000 : Date.parse(retryAfter);
    if (time > now && Number.isFinite(new Date(time).getTime())) return time;
  }
  return now + (status === 403 ? 300_000 : 60_000);
}
