import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { selectRandomDiscoveryShips } from "../../lib/discovery-shuffle";

const candidates = Array.from({ length: 132 }, (_, index) => ({
  id: index === 56 ? "s56-submarine" : index === 95 ? "roks-seoul-ff-952" : `ship-${index}`,
  tier: index % 2 === 0 ? "basic" : "enriched",
  optionalContent: index % 2 === 0 ? null : `Enriched content ${index}`,
}));

test("all 132 Basic and Enriched candidates are reachable without weighting", () => {
  const selectedIds = new Set<string>();

  for (let index = 0; index < candidates.length; index += 1) {
    const random = () => (index + 0.5) / candidates.length;
    selectedIds.add(selectRandomDiscoveryShips(candidates, 1, new Set(), random)[0].id);
  }

  assert.equal(selectedIds.size, 132);
  assert.ok(selectedIds.has("s56-submarine"));
  assert.ok(selectedIds.has("roks-seoul-ff-952"));
  assert.ok([...selectedIds].some((id) => candidates.find((ship) => ship.id === id)?.tier === "basic"));
  assert.ok([...selectedIds].some((id) => candidates.find((ship) => ship.id === id)?.tier === "enriched"));
});

test("selection is unique and excludes the currently visible ships", () => {
  const currentlyVisible = new Set(candidates.slice(0, 3).map((ship) => ship.id));
  const selected = selectRandomDiscoveryShips(candidates, 3, currentlyVisible, () => 0);

  assert.equal(selected.length, 3);
  assert.equal(new Set(selected.map((ship) => ship.id)).size, 3);
  assert.ok(selected.every((ship) => !currentlyVisible.has(ship.id)));
});

test("a deterministic 132,000-draw sample has no overrepresented records", () => {
  let state = 0x5eed1234;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
  const counts = new Map(candidates.map((ship) => [ship.id, 0]));

  for (let draw = 0; draw < 132_000; draw += 1) {
    const selected = selectRandomDiscoveryShips(candidates, 1, new Set(), random)[0];
    counts.set(selected.id, (counts.get(selected.id) ?? 0) + 1);
  }

  const values = [...counts.values()];
  assert.ok(Math.min(...values) > 850);
  assert.ok(Math.max(...values) < 1_150);
  assert.ok((counts.get("s56-submarine") ?? 0) < 1_150);
  assert.ok((counts.get("roks-seoul-ff-952") ?? 0) < 1_150);
});

test("Shuffle randomizes the full cached candidate pool with no pagination constraints", () => {
  const homeDataSource = readFileSync("lib/home-data.ts", "utf8");
  const discoveryCatalog = homeDataSource.slice(
    homeDataSource.indexOf("const getDiscoveryShipCandidates"),
    homeDataSource.indexOf("export async function loadCommunityPreviewPosts"),
  );
  const homePageSource = readFileSync("app/page.tsx", "utf8");
  const heroSource = readFileSync("components/home/map-hero.tsx", "utf8");

  assert.match(discoveryCatalog, /unstable_cache/);
  assert.match(discoveryCatalog, /prisma\.ship\.findMany/);
  assert.doesNotMatch(discoveryCatalog, /\btake\b|\bskip\b|\bwhere\b/);
  assert.match(discoveryCatalog, /revalidate: DISCOVERY_CATALOG_REVALIDATE_SECONDS/);
  assert.match(discoveryCatalog, /selectRandomDiscoveryShips\(candidates, candidates\.length\)/);
  assert.match(homePageSource, /export const dynamic = "force-dynamic"/);
  assert.match(heroSource, /onClick=\{shuffleDiscoveryShips\}/);
  assert.doesNotMatch(heroSource, /discoveryOffset|setDiscoveryOffset/);
});
