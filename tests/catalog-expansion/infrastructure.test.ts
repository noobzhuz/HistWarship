import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { OpenStatus, ShipType } from "@prisma/client";

import { foldSearchText, getSearchQueryVariants } from "../../lib/search-normalization";
import {
  assertDatabaseProjectIdentity,
  executeCatalogInsertion,
  getCanonicalDigest,
  getCatalogShipId,
  getCatalogSiteId,
  planCatalogInsertion,
  type CatalogInsertionAdapter,
  type CatalogState,
} from "../../prisma/catalog-insertion";
import {
  existingSiteFixtureBatch,
  infrastructureFixtureBatch,
} from "../../prisma/catalog-insertion-fixture";
import type { SeedShip } from "../../prisma/seed-data";
import { mapShipType } from "../../prisma/ship-type-mapping";

const emptyState = (): CatalogState => ({
  sites: [],
  ships: [],
  catalogIsolationDigest: "protected-catalog",
  communityIsolationDigest: "protected-community",
});

test("Basic Seed Ships may omit optional class and launch facts", () => {
  const ship: SeedShip = {
    id: "basic-ship",
    slug: "basic-ship",
    name: "Basic Ship",
    type: "Monitor",
    country: "Test Country",
    siteSlug: "basic-site",
    summary: "A verified Basic catalog fixture.",
    image: "/placeholder-ship.svg",
  };

  assert.equal(ship.className, undefined);
  assert.equal(ship.launched, undefined);
});

test("existing vessel categories map to Prisma enums while precise labels remain separate", () => {
  const expectations: Array<[string, ShipType]> = [
    ["Battleship", ShipType.BATTLESHIP],
    ["Protected cruiser", ShipType.CRUISER],
    ["Destroyer", ShipType.DESTROYER],
    ["Frigate", ShipType.FRIGATE],
    ["Corvette", ShipType.CORVETTE],
    ["Aircraft carrier", ShipType.AIRCRAFT_CARRIER],
    ["Submarine", ShipType.SUBMARINE],
    ["Amphibious landing ship", ShipType.AMPHIBIOUS_SHIP],
    ["Minesweeper", ShipType.MINESWEEPER],
    ["Training ship", ShipType.TRAINING_SHIP],
    ["Sailing frigate", ShipType.SAILING_WARSHIP],
    ["Ship of the line", ShipType.SAILING_WARSHIP],
    ["Missile boat", ShipType.MISSILE_BOAT],
    ["Monitor", ShipType.OTHER],
  ];

  for (const [label, expected] of expectations) assert.equal(mapShipType(label), expected, label);
});

test("ASCII search variants preserve Unicode display names for approved examples", () => {
  assert.equal(foldSearchText("Småland"), "smaland");
  assert.equal(foldSearchText("Błyskawica"), "blyskawica");
  assert.equal(foldSearchText("Sælen"), "saelen");
  assert.deepEqual(getSearchQueryVariants("HSwMS Smaland"), ["HSwMS Smaland", "hswms småland"]);
  assert.deepEqual(getSearchQueryVariants("ORP blyskawica"), ["ORP blyskawica", "orp błyskawica"]);
  assert.deepEqual(getSearchQueryVariants("HDMS saelen"), ["HDMS saelen", "hdms sælen"]);
});

test("Basic Ship and MuseumSite pages omit unavailable sections and retain placeholder fallbacks", () => {
  const shipPage = readFileSync("app/ships/[slug]/page.tsx", "utf8");
  const sitePage = readFileSync("app/sites/[slug]/page.tsx", "utf8");

  assert.match(shipPage, /ship\.heroImageUrl \?\? "\/placeholder-ship\.svg"/);
  assert.match(shipPage, /hasText\(ship\.whyVisit\)/);
  assert.match(shipPage, /hasText\(ship\.history\)/);
  assert.match(shipPage, /technicalRows\.length > 0/);
  assert.match(sitePage, /site\.heroImageUrl \?\? "\/placeholder-site\.svg"/);
  assert.match(sitePage, /showDescription &&/);
  assert.match(sitePage, /visitorInfo &&/);
  assert.match(sitePage, /accessibilityNotes &&/);
  assert.match(sitePage, /site\.ships\.map/);
});

test("the dry-run batch models two Ships sharing one MuseumSite", () => {
  const plan = planCatalogInsertion(infrastructureFixtureBatch, emptyState());

  assert.equal(plan.siteInserts.length, 1);
  assert.equal(plan.shipInserts.length, 2);
  assert.equal(new Set(plan.shipInserts.map((ship) => ship.siteSlug)).size, 1);
  assert.equal(plan.writeCount, 3);
});

test("an approved Ship can reuse an existing MuseumSite without inserting a duplicate marker", () => {
  const state = emptyState();
  state.sites.push({
    id: "existing-site-id",
    slug: "phase-2a-existing-fixture-site",
    name: "Existing Fixture Site",
    canonicalDigest: "existing-site-is-protected",
  });

  const plan = planCatalogInsertion(existingSiteFixtureBatch, state);

  assert.deepEqual(plan.reusedSiteSlugs, ["phase-2a-existing-fixture-site"]);
  assert.equal(plan.siteInserts.length, 0);
  assert.equal(plan.shipInserts.length, 1);
  assert.equal(plan.writeCount, 1);
});

test("batch validation rejects identity collisions and unapproved scope expansion", () => {
  const collidingState = emptyState();
  collidingState.ships.push({
    id: "unrelated-id",
    slug: "unrelated-slug",
    name: infrastructureFixtureBatch.ships[0].name,
    canonicalDigest: "different",
    siteSlug: "another-site",
  });
  assert.throws(
    () => planCatalogInsertion(infrastructureFixtureBatch, collidingState),
    /Ship identity collision/,
  );

  const expanded = structuredClone(infrastructureFixtureBatch);
  expanded.ships.push({
    ...expanded.ships[0],
    id: getCatalogShipId("unapproved-ship"),
    slug: "unapproved-ship",
    name: "Unapproved Ship",
  });
  assert.throws(() => planCatalogInsertion(expanded, emptyState()), /allowlist/);
});

test("controlled insertion snapshots, remains isolated, and has a zero-write second plan", async () => {
  const state = emptyState();
  let snapshotCount = 0;

  const readState = async (): Promise<CatalogState> => structuredClone(state);
  const insertSite = async (site: (typeof infrastructureFixtureBatch.sites)[number]) => {
    state.sites.push({
      id: site.id,
      slug: site.slug,
      name: site.name,
      canonicalDigest: getCanonicalDigest(site),
    });
  };
  const insertShip = async (ship: (typeof infrastructureFixtureBatch.ships)[number]) => {
    state.ships.push({
      id: ship.id,
      slug: ship.slug,
      name: ship.name,
      canonicalDigest: getCanonicalDigest(ship),
      siteSlug: ship.siteSlug,
    });
  };
  const adapter: CatalogInsertionAdapter = {
    readState,
    insertSite,
    insertShip,
    writePrivateSnapshot: async (snapshot) => {
      snapshotCount += 1;
      assert.deepEqual(snapshot, emptyState());
      return ".local/catalog-snapshots/fixture.json";
    },
    transaction: async (work) => work({ readState, insertSite, insertShip }),
  };

  const result = await executeCatalogInsertion(adapter, infrastructureFixtureBatch);

  assert.equal(snapshotCount, 1);
  assert.equal(result.plan.writeCount, 3);
  assert.equal(result.repeatPlan.writeCount, 0);
  assert.equal(state.catalogIsolationDigest, "protected-catalog");
  assert.equal(state.communityIsolationDigest, "protected-community");
});

test("deterministic IDs, status evidence, coordinate bounds, and placeholders are enforced", () => {
  assert.equal(getCatalogSiteId("example-site"), "catalog-site-example-site");
  assert.equal(getCatalogShipId("example-ship"), "catalog-ship-example-ship");

  const invalidStatus = structuredClone(infrastructureFixtureBatch);
  invalidStatus.ships[0].openStatus = OpenStatus.OPEN;
  assert.throws(() => planCatalogInsertion(invalidStatus, emptyState()), /dated source evidence/);

  const invalidCoordinate = structuredClone(infrastructureFixtureBatch);
  invalidCoordinate.sites[0].latitude = "91";
  assert.throws(() => planCatalogInsertion(invalidCoordinate, emptyState()), /invalid latitude/);
});

test("Supabase project identity checks accept direct and pooler URLs only for the approved ref", () => {
  const projectRef = "abcdefghijklmnopqrst";
  assert.doesNotThrow(() => assertDatabaseProjectIdentity([
    `postgresql://postgres:secret@db.${projectRef}.supabase.co:5432/postgres`,
    `postgresql://postgres.${projectRef}:secret@aws-0-us-east-1.pooler.supabase.com:6543/postgres`,
  ], projectRef));
  assert.throws(
    () => assertDatabaseProjectIdentity([
      "postgresql://postgres:secret@db.wrongprojectref.supabase.co:5432/postgres",
    ], projectRef),
    /does not match/,
  );
});
