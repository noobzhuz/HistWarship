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

// Count the whole view, including pending tiles. A few fast errors shouldn't
// outrun a much larger set of successful responses on a slow connection.
export function tileHealth(visible: number, loaded: number, failed: number, elapsed: number) {
  if (failed >= 3 && failed > visible / 2) return "failed";
  if (loaded > 0) return "ready";
  return visible > 0 && elapsed >= tileTimeout ? "failed" : "waiting";
}
