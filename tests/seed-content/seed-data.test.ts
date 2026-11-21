import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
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
const approvedUkShipSlugs = ["hms-belfast", "hms-victory"] as const;
const approvedUkSiteSlugs = ["hms-belfast-site", "portsmouth-historic-dockyard"] as const;
const ukReviewedAtIso = "2026-11-20T12:00:00.000Z";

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

const getUkShip = (slug: (typeof approvedUkShipSlugs)[number]) => {
  const ship = ships.find((candidate) => candidate.slug === slug);

  assert.ok(ship, `Missing approved UK ship seed record: ${slug}`);
  return ship;
};

const getUkSite = (slug: (typeof approvedUkSiteSlugs)[number]) => {
  const site = sites.find((candidate) => candidate.slug === slug);

  assert.ok(site, `Missing approved UK museum site seed record: ${slug}`);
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

test("the approved UK records retain their canonical slugs and associations", () => {
  assert.equal(sites.length, 7);
  assert.equal(ships.length, 9);
  assert.deepEqual(getUkSite("hms-belfast-site").shipSlugs, ["hms-belfast"]);
  assert.deepEqual(getUkSite("portsmouth-historic-dockyard").shipSlugs, ["hms-victory"]);
  assert.equal(getUkShip("hms-belfast").siteSlug, "hms-belfast-site");
  assert.equal(getUkShip("hms-victory").siteSlug, "portsmouth-historic-dockyard");
});

test("all four UK records contain approved content and dated official status evidence", () => {
  for (const slug of approvedUkSiteSlugs) {
    const site = getUkSite(slug);

    assert.equal(site.openStatus, "OPEN");
    assert.equal(site.statusUpdatedAt?.toISOString(), ukReviewedAtIso);
    assert.match(site.statusSourceUrl ?? "", /^https:\/\//);
    assert.ok(site.description);
    assert.ok(site.visitorInfo);
    assert.ok(site.accessibilityNotes);
    assert.ok(site.sourceNotes?.includes("2026-11-20"));
    assert.equal(site.visitDurationMinutes, null);
  }

  for (const slug of approvedUkShipSlugs) {
    const ship = getUkShip(slug);

    assert.equal(ship.openStatus, "OPEN");
    assert.equal(ship.statusUpdatedAt?.toISOString(), ukReviewedAtIso);
    assert.match(ship.statusSourceUrl ?? "", /^https:\/\//);
    assert.ok(ship.overview);
    assert.ok(ship.whyVisit);
    assert.ok(ship.history);
    assert.ok(ship.visitorNotes);
    assert.ok(ship.sourceNotes?.includes("2026-11-20"));
  }
});

test("HMS Belfast content keeps access claims date- and route-specific", () => {
  const ship = getUkShip("hms-belfast");
  const site = getUkSite("hms-belfast-site");

  assert.equal(ship.hullNumber, "C35");
  assert.doesNotMatch(ship.summary, /open to visitors|wheelchair accessible|guided tour/i);
  assert.match(ship.visitorNotes ?? "", /routes and step-free access can vary by date and by tour/i);
  assert.match(site.accessibilityNotes ?? "", /varies by route and date/i);
  assert.doesNotMatch(site.visitorInfo ?? "", /large bags|footwear/i);
  assert.doesNotMatch(site.visitorInfo ?? "", /includes? (a|the) guided tour/i);
});

test("HMS Victory distinguishes first commission, continuing commission, restoration, and access", () => {
  const victory = getUkShip("hms-victory");

  assert.equal(victory.commissionedYear, 1778);
  assert.equal(victory.decommissionedYear, null);
  assert.equal(victory.preservationStatus, "RESTORATION");
  assert.equal(victory.openStatus, "OPEN");
  assert.match(victory.history ?? "", /first commissioned in 1778/i);
  assert.match(victory.history ?? "", /remains in commission/i);
  assert.match(victory.technicalInfo?.commissioningContext?.toString() ?? "", /remains commissioned/i);
  assert.equal(victory.technicalInfo?.armamentAtTrafalgar, "104 guns");
  assert.equal(victory.technicalInfo?.complementAtTrafalgar, "821");
  assert.match(victory.statusNote ?? "", /temporary closures|restricted views/i);
  assert.doesNotMatch(victory.whyVisit ?? "", /every deck|all cabins|unrestricted/i);
});

test("UK seed mappings preserve review dates, null clearing, and logical idempotency", () => {
  for (const slug of approvedUkSiteSlugs) {
    const site = getUkSite(slug);
    const first = getSiteCatalogUpdateData(site);
    const second = getSiteCatalogUpdateData(site);

    assert.equal(first.statusUpdatedAt?.toISOString(), ukReviewedAtIso);
    assert.equal(first.visitDurationMinutes, null);
    assert.deepEqual(first, second);
  }

  for (const slug of approvedUkShipSlugs) {
    const ship = getUkShip(slug);
    const first = getShipCatalogUpdateData(ship);
    const second = getShipCatalogUpdateData(ship);

    assert.equal(first.statusUpdatedAt?.toISOString(), ukReviewedAtIso);
    assert.deepEqual(first, second);
  }

  assert.equal(getShipCatalogUpdateData(getUkShip("hms-victory")).decommissionedYear, null);
});

test("ship details use a nationality-neutral identifier label", () => {
  const source = readFileSync("app/ships/[slug]/page.tsx", "utf8");

  assert.match(source, /label: "Hull \/ pennant number"/);
  assert.doesNotMatch(source, /label: "Hull number"/);
});

test("catalog records outside the approved U.S. and UK batches remain byte-for-byte equivalent as data", () => {
  const approvedSiteSet = new Set<string>([...approvedSiteSlugs, ...approvedUkSiteSlugs]);
  const approvedShipSet = new Set<string>([...approvedShipSlugs, ...approvedUkShipSlugs]);
  const otherSites = sites.filter((site) => !approvedSiteSet.has(site.slug));
  const otherShips = ships.filter((ship) => !approvedShipSet.has(ship.slug));

  assert.equal(digest(otherSites), "6849721448cbf6eb48866327f0f5760d8c062aae446c2422322650b2ac3f65e4");
  assert.equal(digest(otherShips), "3c49d0ea2e9ce01d21bbe766f13255f82f0f10090ab3f734389886df2975217b");
});
