import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("public map and discovery catalogs use 15-minute Next caches", () => {
  const mapSource = readFileSync("lib/map-data.ts", "utf8");
  const homeSource = readFileSync("lib/home-data.ts", "utf8");

  assert.match(mapSource, /MAP_CATALOG_REVALIDATE_SECONDS = 15 \* 60/);
  assert.match(mapSource, /unstable_cache[\s\S]*public-map-catalog-v1[\s\S]*revalidate: MAP_CATALOG_REVALIDATE_SECONDS/);
  assert.match(homeSource, /DISCOVERY_CATALOG_REVALIDATE_SECONDS = 15 \* 60/);
  assert.match(homeSource, /unstable_cache[\s\S]*public-discovery-catalog-v1[\s\S]*revalidate: DISCOVERY_CATALOG_REVALIDATE_SECONDS/);
});

test("responsive thumbnail sizes match their rendered card widths", () => {
  const homeSource = readFileSync("components/home/map-hero.tsx", "utf8");
  const siteSource = readFileSync("app/sites/[slug]/page.tsx", "utf8");

  assert.match(homeSource, /sizes="\(min-width: 640px\) 96px, 80px"/);
  assert.match(siteSource, /sizes="\(min-width: 1280px\) 430px,[^"]+calc\(100vw - 40px\)"/);
});

test("detail pages memoize full lookups and start public Community reads concurrently", () => {
  for (const path of ["app/ships/[slug]/page.tsx", "app/sites/[slug]/page.tsx"]) {
    const source = readFileSync(path, "utf8");

    assert.match(source, /const get(?:Ship|Site)BySlug = cache/);
    assert.match(source, /generateMetadata[\s\S]+get(?:Ship|Site)BySlug\(slug\)/);
    assert.match(source, /Promise\.all\(\[[\s\S]+getRelatedCommunityPreviewBySlug/);
  }
});
