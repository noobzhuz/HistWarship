import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";

import { ships, sites } from "../../prisma/seed-data";
import {
  getShipCatalogUpdateData,
  getShipEnrichmentData,
  getSiteCatalogUpdateData,
  getSiteEnrichmentData,
} from "../../prisma/seed-mappings";

const approvedShipSlugs = [
  "uss-salem",
  "uss-massachusetts",
  "uss-lionfish",
  "uss-joseph-p-kennedy-jr",
] as const;
const approvedSiteSlugs = [
  "united-states-naval-shipbuilding-museum",
  "battleship-cove",
] as const;
const reviewedAtIso = "2026-11-19T12:00:00.000Z";

const getShip = (slug: (typeof approvedShipSlugs)[number]) => {
  const ship = ships.find((candidate) => candidate.slug === slug);

  assert.ok(ship, `Missing approved ship seed record: ${slug}`);
  return ship;
};

const getSite = (slug: (typeof approvedSiteSlugs)[number]) => {
  const site = sites.find((candidate) => candidate.slug === slug);

  assert.ok(site, `Missing approved museum site seed record: ${slug}`);
  return site;
};

const digest = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");

test("the approved U.S. records retain their canonical slugs and associations", () => {
  assert.equal(sites.length, 7);
  assert.equal(ships.length, 9);

  assert.deepEqual(getSite("united-states-naval-shipbuilding-museum").shipSlugs, ["uss-salem"]);
  assert.deepEqual(getSite("battleship-cove").shipSlugs, [
    "uss-massachusetts",
    "uss-lionfish",
    "uss-joseph-p-kennedy-jr",
  ]);
  assert.equal(getShip("uss-salem").siteSlug, "united-states-naval-shipbuilding-museum");

  for (const slug of approvedShipSlugs.slice(1)) {
    assert.equal(getShip(slug).siteSlug, "battleship-cove");
  }
});

test("all six approved records contain reviewed content and dated official status evidence", () => {
  for (const slug of approvedSiteSlugs) {
    const site = getSite(slug);

    assert.equal(site.openStatus, "OPEN");
    assert.equal(site.statusUpdatedAt?.toISOString(), reviewedAtIso);
    assert.match(site.statusSourceUrl ?? "", /^https:\/\//);
    assert.ok(site.description);
    assert.ok(site.visitorInfo);
    assert.ok(site.sourceNotes?.includes("2026-11-19"));
  }

  for (const slug of approvedShipSlugs) {
    const ship = getShip(slug);

    assert.equal(ship.openStatus, "OPEN");
    assert.equal(ship.statusUpdatedAt?.toISOString(), reviewedAtIso);
    assert.match(ship.statusSourceUrl ?? "", /^https:\/\//);
    assert.ok(ship.overview);
    assert.ok(ship.whyVisit);
    assert.ok(ship.history);
    assert.ok(ship.visitorNotes);
    assert.ok(ship.sourceNotes?.includes("2026-11-19"));
    assert.doesNotMatch(ship.summary, /open to visitors|currently open|visitors can explore/i);
  }

  assert.match(getShip("uss-salem").statusNote ?? "", /seasonally/i);
  assert.match(getSite("united-states-naval-shipbuilding-museum").statusNote ?? "", /seasonally/i);
});

test("seed enrichment mappings carry source notes and status dates deterministically", () => {
  const salem = getShip("uss-salem");
  const museum = getSite("united-states-naval-shipbuilding-museum");
  const firstShipMapping = getShipEnrichmentData(salem);
  const secondShipMapping = getShipEnrichmentData(salem);
  const firstSiteMapping = getSiteEnrichmentData(museum);
  const secondSiteMapping = getSiteEnrichmentData(museum);

  assert.equal(firstShipMapping.sourceNotes, salem.sourceNotes);
  assert.equal(firstShipMapping.statusUpdatedAt?.toISOString(), reviewedAtIso);
  assert.equal(firstSiteMapping.sourceNotes, museum.sourceNotes);
  assert.equal(firstSiteMapping.statusUpdatedAt?.toISOString(), reviewedAtIso);
  assert.deepEqual(firstShipMapping, secondShipMapping);
  assert.deepEqual(firstSiteMapping, secondSiteMapping);
});

test("Battleship Cove explicitly clears the unsupported visit duration", () => {
  const battleshipCove = getSite("battleship-cove");
  const mappedData = getSiteEnrichmentData(battleshipCove);

  assert.equal(battleshipCove.visitDurationMinutes, null);
  assert.equal(mappedData.visitDurationMinutes, null);
});

test("targeted catalog mappings exclude protected identity, coordinate, image, and relationship fields", () => {
  const siteUpdate = getSiteCatalogUpdateData(getSite("battleship-cove"));
  const shipUpdate = getShipCatalogUpdateData(getShip("uss-salem"));

  for (const protectedField of [
    "id",
    "slug",
    "name",
    "city",
    "region",
    "country",
    "latitude",
    "longitude",
    "heroImageUrl",
    "galleryImages",
    "ships",
  ]) {
    assert.equal(protectedField in siteUpdate, false, `Site update contains ${protectedField}`);
  }

  for (const protectedField of [
    "id",
    "slug",
    "name",
    "alternateNames",
    "shipClass",
    "type",
    "typeLabel",
    "nation",
    "country",
    "launchedYear",
    "heroImageUrl",
    "galleryImages",
    "siteId",
    "site",
  ]) {
    assert.equal(protectedField in shipUpdate, false, `Ship update contains ${protectedField}`);
  }
});

test("USS Joseph P. Kennedy Jr. technical facts retain explicit as-built context", () => {
  const technicalInfo = getShip("uss-joseph-p-kennedy-jr").technicalInfo;

  assert.equal(
    technicalInfo?.configurationContext,
    "Selected specifications are as built; the ship was later modernized under FRAM I",
  );
  assert.equal(technicalInfo?.lengthAsBuilt, "390 ft 6 in");
  assert.equal(technicalInfo?.maximumSpeedAsBuilt, "35 knots");
  assert.equal(technicalInfo?.mainBatteryAsBuilt, "Six 5-inch/38 guns");
  assert.equal(technicalInfo?.complementAsBuilt, "367");
});

test("out-of-scope catalog seed records remain byte-for-byte equivalent as data", () => {
  const approvedSiteSet = new Set<string>(approvedSiteSlugs);
  const approvedShipSet = new Set<string>(approvedShipSlugs);
  const otherSites = sites.filter((site) => !approvedSiteSet.has(site.slug));
  const otherShips = ships.filter((ship) => !approvedShipSet.has(ship.slug));

  assert.equal(digest(otherSites), "86893cbb6b53c43d241f7e933ceca49f8cdada8b5e11a23004092276ff590bc8");
  assert.equal(digest(otherShips), "a50809a30236fdedb0f0a097ecbdeaebca0d3483ea75135648125e79a00d3f4f");
});
