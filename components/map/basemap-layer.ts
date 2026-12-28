import L from "leaflet";
import { tileHealth, tileTimeout, type Provider } from "@/lib/basemap";

const key = process.env.NEXT_PUBLIC_ARCGIS_API_KEY?.trim();
export const hasArcGIS = !!key;

function createLayer(provider: Provider) {
  if (provider === "arcgis" && key) {
    const service = "https://static-map-tiles-api.arcgis.com/arcgis/rest/services/static-basemap-tiles-service/v1/arcgis/streets/static";
    return L.tileLayer(service + "/tile/{z}/{y}/{x}?token=" + encodeURIComponent(key), {
      // Scale level 0 down for world-spanning profile views below Leaflet zoom 1.
      tileSize: 512, zoomOffset: -1, minNativeZoom: 1, maxZoom: 18,
      attribution: '<a href="https://www.esri.com/">Powered by Esri</a> | Sources: Esri, TomTom, Garmin, FAO, NOAA, USGS, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, and the GIS User Community',
    });
  }
  return L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  });
}

type Tile = { coords: L.Coords; state: "loading" | "loaded" | "failed" };

export function mountBasemap(map: L.Map, provider: Provider, report: (health: "ready" | "failed") => void) {
  const layer = createLayer(provider);
  const tiles = new Map<HTMLImageElement, Tile>();
  let timer: number | undefined;
  let moving = false;
  let inView = true;
  let started = performance.now();
  let previous: "ready" | "failed" | undefined;

  function check() {
    timer = undefined;
    if (moving || document.hidden || !inView) return;
    // At fractional zoom Leaflet scales a native tile grid. Exclude buffered
    // neighbours and fading tiles retained from a previous zoom level.
    const zoom = Math.max(layer.options.minNativeZoom ?? 0, Math.round(map.getZoom()));
    const center = map.project(map.getCenter(), zoom).floor();
    const half = map.getSize().divideBy(2 * map.getZoomScale(map.getZoom(), zoom));
    const bounds = L.bounds(center.subtract(half), center.add(half));
    const size = layer.getTileSize();
    let visible = 0, loaded = 0, failed = 0;
    for (const { coords, state } of tiles.values()) {
      if (coords.z !== zoom) continue;
      const corner = coords.scaleBy(size);
      if (!bounds.overlaps(L.bounds(corner, corner.add(size)))) continue;
      visible++;
      if (state === "loaded") loaded++;
      if (state === "failed") failed++;
    }
    const elapsed = performance.now() - started;
    const health = tileHealth(visible, loaded, failed, elapsed);
    if (health === "waiting") {
      if (visible) timer = window.setTimeout(check, tileTimeout - elapsed);
    } else if (previous !== health) {
      previous = health;
      report(health);
    }
  }

  function schedule() {
    window.clearTimeout(timer);
    // Coalesce a batch of tile events and allow a new pan/zoom to start.
    if (!moving && inView && !document.hidden) {
      timer = window.setTimeout(check, Math.max(0, Math.min(200, started + tileTimeout - performance.now())));
    }
  }
  function restart() {
    started = performance.now();
    schedule();
  }
  function pause() {
    moving = true;
    window.clearTimeout(timer);
  }
  function settle() {
    moving = false;
    restart();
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
      schedule();
    },
  });
  const observer = new IntersectionObserver(([entry]) => {
    if (inView === entry.isIntersecting) return;
    inView = entry.isIntersecting;
    restart();
  });
  observer.observe(map.getContainer());
  document.addEventListener("visibilitychange", restart);
  map.on("movestart", pause).on("moveend", settle);
  layer.addTo(map);
  return () => {
    observer.disconnect();
    document.removeEventListener("visibilitychange", restart);
    map.off("movestart", pause).off("moveend", settle);
    layer.remove().off();
    window.clearTimeout(timer);
  };
}
