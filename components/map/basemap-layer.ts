import L from "leaflet";
import { AtlasTileLayer } from "./atlas-tile-layer";
import { OsmTileLayer, TileRequestError } from "./osm-tile-layer";
import { restrictionUntil, tileArea, tileGrace, tileHealth, tileTimeout, type Provider } from "@/lib/basemap";

const key = process.env.NEXT_PUBLIC_ARCGIS_API_KEY?.trim();
export const hasArcGIS = !!key;

// Continue filling exposed edges during a drag. Waiting for moveend leaves
// wide gaps on both desktop and touch screens during a long pan.
const gridOptions = { updateWhenZooming: false, updateWhenIdle: false, updateInterval: 80 };

function createLayer(provider: Provider) {
  if (provider === "arcgis" && key) {
    const service = "https://static-map-tiles-api.arcgis.com/arcgis/rest/services/static-basemap-tiles-service/v1/arcgis/streets/static";
    return new AtlasTileLayer(service + "/tile/{z}/{y}/{x}?token=" + encodeURIComponent(key), {
      ...gridOptions,
      // Scale level 0 down for world-spanning profile views below Leaflet zoom 1.
      tileSize: 512, zoomOffset: -1, minNativeZoom: 1, maxZoom: 18,
      attribution: '<a href="https://www.esri.com/">Powered by Esri</a> | Sources: Esri, TomTom, Garmin, FAO, NOAA, USGS, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, and the GIS User Community',
    });
  }
  return new OsmTileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    ...gridOptions,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  });
}

type Tile = { coords: L.Coords; state: "loading" | "loaded" | "failed" };
const cooldownKey = "warship.basemap.osmBlockedUntil";
let memoryDeadline = 0;

export function osmCooldown() {
  try { return Math.max(memoryDeadline, Number(sessionStorage.getItem(cooldownKey)) || 0); }
  catch { return memoryDeadline; }
}

function viewport(map: L.Map, layer: L.TileLayer) {
  // Use the display grid, not the service URL zoom. ArcGIS maps grid 1 to URL 0.
  const zoom = Math.max(layer.options.minNativeZoom ?? 0, Math.round(map.getZoom()));
  const center = map.project(map.getCenter(), zoom).floor();
  const half = map.getSize().divideBy(2 * map.getZoomScale(map.getZoom(), zoom));
  const world = map.getPixelWorldBounds(zoom);
  return {
    zoom, size: layer.getTileSize().x,
    left: center.x - half.x, right: center.x + half.x,
    top: Math.max(world.min!.y, center.y - half.y),
    bottom: Math.min(world.max!.y, center.y + half.y),
  };
}

export function mountBasemap(map: L.Map, provider: Provider, report: (health: "ready" | "failed") => void) {
  const layer = createLayer(provider);
  const tiles = new Map<HTMLImageElement, Tile>();
  if (provider === "osm" && osmCooldown() > Date.now()) {
    const blocked = window.setTimeout(() => report("failed"), 0);
    return () => window.clearTimeout(blocked);
  }

  let timer: number | undefined;
  let moving = false;
  let inView = true;
  let stopped = false;
  let started = performance.now();
  let hiddenAt: number | undefined = document.hidden ? started : undefined;
  let previous: "ready" | "failed" | undefined;

  function schedule(delay = 60) {
    if (stopped || moving || hiddenAt !== undefined || timer !== undefined) return;
    timer = window.setTimeout(check, delay);
  }

  function clearTimer() {
    window.clearTimeout(timer);
    timer = undefined;
  }

  function check() {
    timer = undefined;
    if (stopped || moving || hiddenAt !== undefined) return;
    const view = viewport(map, layer);
    const expected = (view.right - view.left) * Math.max(0, view.bottom - view.top);
    let loaded = 0, failed = 0;
    for (const { coords, state } of tiles.values()) {
      if (state === "loaded") loaded += tileArea(view, coords);
      if (state === "failed") failed += tileArea(view, coords);
    }
    const elapsed = performance.now() - started;
    const health = tileHealth(expected, loaded, failed, elapsed);
    if (health !== "waiting" && previous !== health) {
      previous = health;
      report(health);
    }
    if (health === "waiting") {
      // The watchdog also covers a viewport with no tile events at all.
      schedule(Math.min(250, (elapsed < tileTimeout ? tileTimeout : tileGrace) - elapsed));
    }
  }

  function visibility() {
    const now = performance.now();
    if (!inView || document.hidden) {
      hiddenAt ??= now;
      clearTimer();
    } else if (hiddenAt !== undefined) {
      started += now - hiddenAt;
      hiddenAt = undefined;
      schedule();
    }
  }
  function pause() {
    moving = true;
    clearTimer();
  }
  function settle() {
    moving = false;
    started = hiddenAt ?? performance.now();
    clearTimer();
    // Let the fractional zoom grid reconcile before inspecting it.
    schedule(150);
  }
  function discard({ tile }: L.TileEvent) {
    tiles.delete(tile);
    schedule();
  }
  layer.on({
    tileloadstart: ({ tile, coords }) => {
      tiles.set(tile, { coords, state: "loading" });
      schedule();
    },
    tileabort: discard,
    tileunload: discard,
    tileload: ({ tile }) => {
      const entry = tiles.get(tile);
      if (entry && tile.naturalWidth) entry.state = "loaded";
      schedule();
    },
    tileerror: event => {
      const entry = tiles.get(event.tile);
      if (!entry || event.error?.name === "AbortError" || event.tile.src === L.Util.emptyImageUrl) {
        return discard(event);
      }
      entry.state = "failed";
      const error = event.error;
      if (layer instanceof OsmTileLayer && error instanceof TileRequestError) {
        const until = restrictionUntil(error.status, error.retryAfter, Date.now());
        if (until && tileArea(viewport(map, layer), entry.coords) > 0) {
          stopped = true;
          clearTimer();
          layer.stopRequests();
          try { sessionStorage.setItem(cooldownKey, String(until)); } catch { memoryDeadline = until; }
          // Manual selections can remain on the error notice until Retry.
          // Detach after Leaflet finishes processing the current tileerror.
          queueMicrotask(() => layer.remove());
          report("failed");
          return;
        }
      }
      schedule();
    },
  });
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting && entry.intersectionRatio > 0;
    visibility();
  });
  observer.observe(map.getContainer());
  document.addEventListener("visibilitychange", visibility);
  map.on("movestart", pause).on("moveend resize", settle);
  layer.addTo(map);
  schedule();
  return () => {
    stopped = true;
    observer.disconnect();
    document.removeEventListener("visibilitychange", visibility);
    map.off("movestart", pause).off("moveend resize", settle);
    layer.remove().off();
    tiles.clear();
    clearTimer();
  };
}
