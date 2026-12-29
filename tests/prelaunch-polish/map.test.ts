import assert from "node:assert/strict";
import test from "node:test";

import { clusterProjectedItems, selectCollisionFreeLabels } from "../../lib/map-layout";
import { groupSites, readFilter } from "../../lib/map-filters";
import { markerStyle } from "../../lib/map-markers";
import { restrictionUntil, startBasemap, tileArea, tileHealth } from "../../lib/basemap";
import {
  parseMapNavigationState,
  parseMapNavigationUrl,
  readBasemap,
  resolveInitialMapNavigationState,
  resolveMapSelection,
  updateMapNavigationUrl,
} from "../../lib/map-navigation";

test("Auto prefers OSM, remembers a working fallback and offers one alternate", () => {
  assert.deepEqual(startBasemap(null, false, true), { mode: "auto", provider: "osm", alternate: "arcgis" });
  assert.deepEqual(startBasemap("unknown", true, true), { mode: "auto", provider: "arcgis", alternate: "osm" });
  assert.deepEqual(startBasemap("arcgis", true, false), { mode: "auto", provider: "osm" });
  assert.deepEqual(startBasemap("osm", false, false, "arcgis"), { mode: "auto", provider: "osm" });
});

test("explicit choices pin a single layer even with a remembered fallback", () => {
  for (const provider of ["osm", "arcgis"] as const) {
    const pinned = { mode: provider, provider };
    assert.deepEqual(startBasemap(provider, true, true), pinned);
    assert.deepEqual(startBasemap(provider === "osm" ? "arcgis" : "osm", true, true, provider), pinned);
  }
});

test("viewport area governs readiness and early failure even on a single tile", () => {
  assert.equal(tileHealth(100, 90, 10, 250), "ready");
  assert.equal(tileHealth(100, 89, 11, 250), "waiting");
  assert.equal(tileHealth(100, 0, 49, 250), "waiting");
  assert.equal(tileHealth(100, 50, 50, 250), "failed");
  assert.equal(tileHealth(1, 0, 1, 0), "failed");
});

test("missing tiles, partial stalls and empty tracking have finite deadlines", () => {
  assert.equal(tileHealth(8, 0, 0, 4999), "waiting");
  assert.equal(tileHealth(8, 0, 0, 5000), "failed");
  assert.equal(tileHealth(1, 0, 1, 5000), "failed");
  assert.equal(tileHealth(8, 1, 0, 5000), "failed");
  assert.equal(tileHealth(0, 0, 0, 5000), "failed");
  assert.equal(tileHealth(100, 79, 0, 5000), "failed");
  assert.equal(tileHealth(100, 80, 0, 5000), "waiting");
  assert.equal(tileHealth(100, 89, 0, 7999), "waiting");
  assert.equal(tileHealth(100, 89, 0, 8000), "failed");
  assert.equal(tileHealth(100, 90, 0, 8000), "ready");
});

test("fractional viewport counts clipped and wrapped tiles but excludes old grids", () => {
  const view = { zoom: 1, size: 512, left: -0.5, right: 560, top: 0, bottom: 400.5 };
  assert.equal(tileArea(view, { x: -1, y: 0, z: 1 }), 0.5 * 400.5);
  assert.equal(tileArea(view, { x: 0, y: 0, z: 1 }), 512 * 400.5);
  assert.equal(tileArea(view, { x: 1, y: 0, z: 1 }), 48 * 400.5);
  assert.equal(tileArea(view, { x: 0, y: -1, z: 1 }), 0);
  assert.equal(tileArea(view, { x: 0, y: 0, z: 2 }), 0);
  assert.equal(tileArea({ ...view, size: 256 }, { x: 2, y: 1, z: 1 }), 48 * 144.5);
});

test("restrictions honor Retry-After in both forms with bounded defaults", () => {
  const now = Date.UTC(2026, 11, 29);
  assert.equal(restrictionUntil(429, "120", now), now + 120000);
  assert.equal(restrictionUntil(429, new Date(now + 3000).toUTCString(), now), now + 3000);
  assert.equal(restrictionUntil(429, "invalid", now), now + 60000);
  assert.equal(restrictionUntil(403, null, now), now + 300000);
  assert.equal(restrictionUntil(500, "60", now), 0);
});

test("Explore retains explicit basemaps across marker, viewport and filter changes", () => {
  for (const value of ["osm", "arcgis"]) {
    const url = new URL("/map?basemap=" + value, "https://example.test");
    const path = updateMapNavigationUrl(url.href, {
      center: [42, -71], zoom: 8.25, filter: "visited", selectedSiteSlug: "cove",
    });
    assert.equal(readBasemap(new URL(path, url).searchParams), value);
  }
  for (const query of ["", "basemap=other", "basemap=arcgis&basemap=osm"]) {
    assert.equal(readBasemap(new URLSearchParams(query)), undefined);
  }
});

test("nearby map sites cluster while the selected site remains independently reachable", () => {
  const sites = [
    { item: { slug: "selected" }, x: 100, y: 100 },
    { item: { slug: "nearby-a" }, x: 110, y: 102 },
    { item: { slug: "nearby-b" }, x: 119, y: 106 },
    { item: { slug: "distant" }, x: 300, y: 250 },
  ];
  const groups = clusterProjectedItems(sites, 44, "selected");

  assert.deepEqual(groups.map((group) => group.items.map((site) => site.slug)), [
    ["distant"],
    ["nearby-a", "nearby-b"],
    ["selected"],
  ]);
});

test("map labels reject collisions but retain the selected label", () => {
  const visible = selectCollisionFreeLabels([
    { slug: "other", name: "Other museum", x: 102, y: 100 },
    { slug: "selected", name: "Selected museum", x: 100, y: 100 },
    { slug: "clear", name: "Clear museum", x: 320, y: 200 },
  ], { width: 600, height: 400 }, "selected");

  assert.equal(visible.has("selected"), true);
  assert.equal(visible.has("other"), false);
  assert.equal(visible.has("clear"), true);
});

test("eight museum styles have accessible states, exact fills and a common staff foot", () => {
  const labels = ["", "Visited", "Want to visit", "Want to visit, Visited",
    "Favorite", "Favorite, Visited", "Favorite, Want to visit", "Favorite, Want to visit, Visited"];
  for (let i = 0; i < 8; i++) {
    const style = markerStyle({
      favorite: i & 4 ? true : undefined, want: i & 2 ? true : undefined, visited: i & 1 ? true : undefined,
    });
    if (!i) {
      assert.equal(style, undefined);
      continue;
    }
    assert(style);
    assert.equal(style.label, labels[i]);
    assert.equal(style.anchorX, i & 4 ? 22 : 9);
    assert.match(style.svg, /cy="40"/);
    assert.match(style.svg, /stroke="#0F172A"/);
    assert.equal(style.svg.includes("#FFBF00"), i === 4);
    assert.equal(style.svg.includes("#66D4FF"), !!(i & 2));
    assert.equal(style.svg.includes("#047857"), !!(i & 1));
    if ((i & 3) === 3) assert.match(style.svg, /(?:L22 29|H23)Z" fill="#66D4FF"/);
  }
});

test("dense personal markers never join or attract clusters, even with all 99 sites marked", () => {
  for (const count of [0, 1, 7, 98, 99]) {
    const points = Array.from({ length: 99 }, (_, i) => ({
      item: { slug: String(i) }, x: i % 3, y: i % 2, personal: i < count,
    }));
    for (const distance of [72, 58, 44, 0]) {
      for (const selected of [undefined, "0", "98"]) {
        const groups = clusterProjectedItems(points, distance, selected);
        assert.deepEqual(groups.flatMap(g => g.items.map(s => s.slug)).sort(), points.map(p => p.item.slug).sort());
        for (const p of points.filter(p => p.personal || p.item.slug === selected)) {
          assert.deepEqual(groups.find(g => g.items.includes(p.item)), { items: [p.item], x: p.x, y: p.y });
        }
        const ordinary = points.filter(p => !p.personal && p.item.slug !== selected);
        const clusters = groups.filter(g => g.items.length > 1);
        assert.deepEqual(clusters.map(g => g.items.length), distance && ordinary.length > 1 ? [ordinary.length] : []);
      }
    }
  }
});

test("labels prioritize selected then personal sites, keeping personal icons clear", () => {
  const viewport = { width: 600, height: 400 };
  const ordinary = { name: "Museum", slug: "ordinary", x: 108, y: 100 };
  const marked = { name: "Museum", slug: "marked", x: 110, y: 100, personal: markerStyle({ favorite: true }) };
  assert.deepEqual([...selectCollisionFreeLabels([ordinary, marked], viewport)], ["marked"]);
  assert.deepEqual([...selectCollisionFreeLabels([ordinary, marked], viewport, "ordinary")], ["ordinary"]);
  assert.deepEqual([...selectCollisionFreeLabels([{ ...ordinary, x: 40 }, marked], viewport)], ["marked"]);
});

test("personal maps can restore a world-spanning fit on narrow screens", () => {
  const query = "lat=0&lng=0&zoom=0.35&filter=marked";
  assert.equal(parseMapNavigationUrl("https://example.test/u/harbor?tab=map&" + query)?.zoom, 0.35);
  assert.equal(parseMapNavigationUrl("https://example.test/map?" + query), null);
});

test("map navigation state validates and round-trips center, zoom, and selection", () => {
  const href = updateMapNavigationUrl("https://example.test/map?site=old", {
    center: [42.123456, -71.987654],
    zoom: 7.25,
    selectedSiteSlug: "battleship-cove",
  });
  const params = new URL(href, "https://example.test").searchParams;
  const parsed = parseMapNavigationState({
    lat: params.get("lat") ?? undefined,
    lng: params.get("lng") ?? undefined,
    zoom: params.get("zoom") ?? undefined,
    site: params.get("site") ?? undefined,
  });

  assert.deepEqual(parsed, {
    center: [42.12346, -71.98765],
    zoom: 7.25,
    selectedSiteSlug: "battleship-cove",
  });
  assert.equal(parseMapNavigationState({ lat: "91", lng: "0", zoom: "3" }), null);
});

test("current browser URL state wins over stale server props during Back restoration", () => {
  const restored = resolveInitialMapNavigationState(
    undefined,
    "https://example.test/map?site=battleship-cove&lat=41.70660&lng=-71.16330&zoom=7.00",
  );

  assert.deepEqual(restored, {
    center: [41.7066, -71.1633],
    zoom: 7,
    selectedSiteSlug: "battleship-cove",
  });
});

test("Back restores a clicked marker and respects cleared, unknown and direct selections", () => {
  const sites = [{ slug: "cove" }, { slug: "yard" }];
  const url = "https://example.test/map?lat=41.70660&lng=-71.16330&zoom=9";
  assert.equal(resolveMapSelection(sites, undefined, url + "&site=cove"), "cove");
  assert.equal(resolveMapSelection(sites, "yard", url + "&site=cove"), "cove");
  assert.equal(resolveMapSelection(sites, "yard", url), undefined);
  assert.equal(resolveMapSelection(sites, "yard", url + "&site=unknown"), undefined);
  assert.equal(resolveMapSelection(sites, "yard", "https://example.test/map?site=yard"), "yard");
});

test("filters count single museums across every combination and preserve complete states", () => {
  const sites = Array.from({ length: 8 }, (_, i) => ({ id: String(i) }));
  const marks = Object.fromEntries(sites.map(({ id }, i) => [id, Object.freeze({
    favorite: i & 4 ? true : undefined, want: i & 2 ? true : undefined, visited: i & 1 ? true : undefined,
  })]));
  const groups = groupSites(sites, { ...marks, missing: { favorite: true } });
  assert.deepEqual(Object.values(groups).map(group => group.length), [8, 7, 4, 4, 4]);
  for (const group of Object.values(groups)) assert(group.includes(sites[7]));
  assert.equal(markerStyle(marks["7"])?.label, "Favorite, Want to visit, Visited");
  assert.deepEqual(groupSites(sites, {}).marked, []);
  assert.deepEqual(groupSites(sites, { 3: { visited: true } }).visited, [sites[3]]);
});

test("filter URL preserves selected viewport and ignores invalid, repeated or cleared filters", () => {
  const base = "https://example.test/map?filter=other";
  const view = { center: [41, -71] as [number, number], zoom: 7, selectedSiteSlug: "yard" };
  const href = new URL(updateMapNavigationUrl(base, { ...view, filter: "want" }), base).href;
  assert.equal(readFilter(href), "want");
  assert.deepEqual(resolveInitialMapNavigationState(undefined, href), view);
  assert.equal(readFilter(href + "&filter=marked"), "all");
  assert.equal(readFilter(base), "all");
  assert(!updateMapNavigationUrl(href, { ...view, filter: "all" }).includes("filter"));
});

test("labels with too little room at the right or top edge are hidden", () => {
  const point = { slug: "yard", name: "Yard", x: 350, y: 80 };
  assert.equal(selectCollisionFreeLabels([point, { ...point, x: 120, y: 10 }], { width: 390, height: 844 }).size, 0);
});
