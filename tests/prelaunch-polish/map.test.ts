import assert from "node:assert/strict";
import test from "node:test";

import { clusterProjectedItems, selectCollisionFreeLabels } from "../../lib/map-layout";
import {
  parseMapNavigationState,
  resolveInitialMapNavigationState,
  updateMapNavigationUrl,
} from "../../lib/map-navigation";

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
