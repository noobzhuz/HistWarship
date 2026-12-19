import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { OpenStatus, Prisma, ShipType } from "@prisma/client";

import { foldSearchText, getSearchQueryVariants } from "../../lib/search-normalization";
import {
  assertDatabaseProjectIdentity,
  executeCatalogInsertion,
  getCanonicalDigest,
  getCanonicalSiteDigest,
  getCatalogShipId,
  getCatalogSiteId,
  normalizeCatalogCoordinate,
  planCatalogInsertion,
  type CatalogInsertionAdapter,
  type CatalogState,
} from "../../prisma/catalog-insertion";
import { CATALOG_INSERTION_TRANSACTION_OPTIONS } from "../../prisma/prisma-catalog-insertion-adapter";
import { getCatalogHeroImagePath } from "../../prisma/catalog-hero-images";
import { batch1CatalogInsertion } from "../../prisma/catalog-insertion-batch-1";
import { batch2CatalogInsertion } from "../../prisma/catalog-insertion-batch-2";
import { batch3CatalogInsertion } from "../../prisma/catalog-insertion-batch-3";
import { batch4CatalogInsertion } from "../../prisma/catalog-insertion-batch-4";
import { batch5CatalogInsertion } from "../../prisma/catalog-insertion-batch-5";
import { batch6CatalogInsertion } from "../../prisma/catalog-insertion-batch-6";
import { batch7CatalogInsertion } from "../../prisma/catalog-insertion-batch-7";
import { batch8CatalogInsertion } from "../../prisma/catalog-insertion-batch-8";
import { batch9CatalogInsertion } from "../../prisma/catalog-insertion-batch-9";
import {
  existingSiteFixtureBatch,
  infrastructureFixtureBatch,
} from "../../prisma/catalog-insertion-fixture";
import { ships as enrichedShips, sites as enrichedSites, type SeedShip } from "../../prisma/seed-data";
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
  assert.deepEqual(getSearchQueryVariants("hms ocelot"), ["hms ocelot", "HMS Ocelot"]);
  assert.deepEqual(getSearchQueryVariants("hmas vampire"), ["hmas vampire", "HMAS Vampire"]);
  assert.deepEqual(getSearchQueryVariants("js akishio"), ["js akishio", "JS Akishio"]);
  assert.deepEqual(getSearchQueryVariants("ins kurusura"), ["ins kurusura", "INS Kurusura"]);
  assert.deepEqual(getSearchQueryVariants("maille-breze"), ["maille-breze", "Maillé-Brézé"]);
  assert.deepEqual(getSearchQueryVariants("the fighting lady"), ["the fighting lady", "The Fighting Lady"]);
  assert.deepEqual(getSearchQueryVariants("s-309"), ["s-309", "S-309"]);
  assert.deepEqual(getSearchQueryVariants("M52 suduvis"), ["M52 suduvis", "m52 sūduvis"]);
  assert.deepEqual(getSearchQueryVariants("hizirreis"), ["hizirreis", "hızırreis"]);
  assert.deepEqual(getSearchQueryVariants("knm narvik"), ["knm narvik", "KNM Narvik"]);
  assert.equal(foldSearchText("Västervik"), "vastervik");
  assert.equal(foldSearchText("Bremön"), "bremon");
  assert.equal(foldSearchText("Delfín"), "delfin");
  assert.equal(foldSearchText("Uluçalireis"), "ulucalireis");
});

const completionBatches = [
  batch5CatalogInsertion,
  batch6CatalogInsertion,
  batch7CatalogInsertion,
  batch8CatalogInsertion,
  batch9CatalogInsertion,
];

test("completion sprint batches are strictly scoped and plan 107 inserts", () => {
  const expectations = [
    [13, 13, 26],
    [11, 15, 26],
    [7, 12, 19],
    [6, 10, 16],
    [9, 11, 20],
  ];
  let totalWrites = 0;

  completionBatches.forEach((batch, index) => {
    const state = emptyState();
    for (const slug of batch.reusedSiteSlugs) {
      state.sites.push({ id: `protected-${slug}`, slug, name: slug, canonicalDigest: "protected" });
    }
    const plan = planCatalogInsertion(batch, state);
    const [sites, ships, writes] = expectations[index];
    assert.equal(plan.siteInserts.length, sites, batch.key);
    assert.equal(plan.shipInserts.length, ships, batch.key);
    assert.equal(plan.writeCount, writes, batch.key);
    assert.equal(plan.skippedSiteSlugs.length, 0, batch.key);
    assert.equal(plan.skippedShipSlugs.length, 0, batch.key);
    assert.ok(batch.sites.every((record) => record.id === getCatalogSiteId(record.slug)));
    assert.ok(batch.ships.every((record) => record.id === getCatalogShipId(record.slug)));
    assert.ok(batch.sites.every((record) => record.heroImageUrl === getCatalogHeroImagePath("museumSite", record.slug)));
    assert.ok(batch.ships.every((record) => record.heroImageUrl === getCatalogHeroImagePath("ship", record.slug)));
    assert.ok([...batch.sites, ...batch.ships].every((record) =>
      record.openStatus === OpenStatus.UNKNOWN || Boolean(record.statusUpdatedAt && record.statusSourceUrl)));
    assert.ok(!batch.ships.some((record) => ["us-brig-niagara", "olympias-trireme", "drazki-torpedo-boat", "mercator-1932"].includes(record.slug)));
    totalWrites += plan.writeCount;
  });

  assert.equal(totalWrites, 107);
  assert.equal(completionBatches.flatMap((batch) => batch.ships).length, 61);
  assert.equal(completionBatches.flatMap((batch) => batch.sites).length, 46);
});

test("completion sprint identities do not collide with the 71-Ship and 53-site published baseline", () => {
  const publishedBatches = [
    batch1CatalogInsertion,
    batch2CatalogInsertion,
    batch3CatalogInsertion,
    batch4CatalogInsertion,
  ];
  const publishedShips = [enrichedShips, ...publishedBatches.map((batch) => batch.ships)].flat();
  const publishedSites = [enrichedSites, ...publishedBatches.map((batch) => batch.sites)].flat();
  const completionShips = completionBatches.flatMap((batch) => batch.ships);
  const completionSites = completionBatches.flatMap((batch) => batch.sites);
  const allShips = [...publishedShips, ...completionShips];
  const allSites = [...publishedSites, ...completionSites];

  assert.equal(publishedShips.length, 71);
  assert.equal(publishedSites.length, 53);
  assert.equal(allShips.length, 132);
  assert.equal(allSites.length, 99);
  assert.equal(new Set(allShips.map((record) => record.id)).size, allShips.length);
  assert.equal(new Set(allShips.map((record) => record.slug)).size, allShips.length);
  assert.equal(new Set(allSites.map((record) => record.id)).size, allSites.length);
  assert.equal(new Set(allSites.map((record) => record.slug)).size, allSites.length);

  const hullIdentities = allShips
    .filter((record) => record.hullNumber?.trim())
    .map((record) => `${record.country.toLocaleLowerCase("en-US")}:${record.hullNumber?.toLocaleLowerCase("en-US")}`);
  assert.equal(new Set(hullIdentities).size, hullIdentities.length);

  const publishedSiteSlugs = new Set(publishedSites.map((record) => record.slug));
  assert.deepEqual(
    [...new Set(completionBatches.flatMap((batch) => batch.reusedSiteSlugs))].sort(),
    ["dutch-navy-museum", "espaco-cultural-da-marinha", "naval-museum-gdynia"],
  );
  assert.ok(completionBatches.flatMap((batch) => batch.reusedSiteSlugs)
    .every((slug) => publishedSiteSlugs.has(slug)));
});

test("completion manifests exactly match deterministic payload identities and operation counts", () => {
  for (const [index, batch] of completionBatches.entries()) {
    const manifest = JSON.parse(readFileSync(
      `docs/research/global-catalog-expansion/completion-sprint/batch-${index + 5}-manifest.json`,
      "utf8",
    )) as {
      batch: string;
      reusedSiteSlugs: string[];
      museumSites: Array<{ id: string; slug: string; name: string; researchSourceUrls: string[]; coordinateSourceUrl: string; coordinateProvenance: string }>;
      ships: Array<{ id: string; slug: string; name: string; siteSlug: string; researchSourceUrls: string[] }>;
      validationExpectations: { plannedInserts: number; plannedUpdates: number; plannedDeletes: number };
    };
    assert.equal(manifest.batch, batch.key);
    assert.deepEqual(manifest.reusedSiteSlugs, batch.reusedSiteSlugs);
    assert.deepEqual(
      manifest.museumSites.map(({ id, slug, name }) => [id, slug, name]).sort(),
      batch.sites.map(({ id, slug, name }) => [id, slug, name]).sort(),
    );
    assert.deepEqual(
      manifest.ships.map(({ id, slug, name, siteSlug }) => [id, slug, name, siteSlug]).sort(),
      batch.ships.map(({ id, slug, name, siteSlug }) => [id, slug, name, siteSlug]).sort(),
    );
    assert.equal(manifest.validationExpectations.plannedInserts, batch.sites.length + batch.ships.length);
    assert.equal(manifest.validationExpectations.plannedUpdates, 0);
    assert.equal(manifest.validationExpectations.plannedDeletes, 0);
    assert.ok(manifest.museumSites.every((record) => record.researchSourceUrls.length > 0));
    assert.ok(manifest.museumSites.every((record) => record.coordinateSourceUrl.startsWith("https://www.openstreetmap.org/")));
    assert.ok(manifest.museumSites.every((record) => record.coordinateProvenance.includes("visitor entrance")));
    assert.ok(manifest.ships.every((record) => record.researchSourceUrls.length > 0));
  }
});

test("completion sprint realistic Decimal readback is zero-write and preserves shared sites", () => {
  const state = emptyState();
  for (const slug of ["dutch-navy-museum", "naval-museum-gdynia", "espaco-cultural-da-marinha"]) {
    state.sites.push({ id: `protected-${slug}`, slug, name: slug, canonicalDigest: "protected" });
  }

  for (const batch of completionBatches) {
    const firstPlan = planCatalogInsertion(batch, state);
    assert.equal(firstPlan.writeCount, batch.sites.length + batch.ships.length, batch.key);
    for (const record of batch.sites) {
      state.sites.push({
        id: record.id,
        slug: record.slug,
        name: record.name,
        canonicalDigest: getCanonicalSiteDigest({
          ...record,
          latitude: new Prisma.Decimal(record.latitude).toDecimalPlaces(6).toString(),
          longitude: new Prisma.Decimal(record.longitude).toDecimalPlaces(6).toString(),
        }),
      });
    }
    for (const record of batch.ships) {
      state.ships.push({
        id: record.id,
        slug: record.slug,
        name: record.name,
        siteSlug: record.siteSlug,
        canonicalDigest: getCanonicalDigest(record),
      });
    }
    const repeatPlan = planCatalogInsertion(batch, state);
    assert.equal(repeatPlan.writeCount, 0, batch.key);
  }

  assert.equal(state.sites.length, 49);
  assert.equal(state.ships.length, 61);
  assert.equal(batch6CatalogInsertion.ships.filter((record) => record.siteSlug === "buffalo-naval-and-military-park").length, 3);
  assert.equal(batch7CatalogInsertion.ships.filter((record) => record.siteSlug === "german-naval-museum").length, 4);
  assert.equal(batch9CatalogInsertion.ships.filter((record) => record.siteSlug === "pla-navy-museum-qingdao").length, 2);
});

test("reconciled completion inventory has exhaustive dispositions and no duplicate slug", () => {
  const inventory = JSON.parse(readFileSync(
    "docs/research/global-catalog-expansion/completion-sprint/reconciled-inventory.json",
    "utf8",
  )) as { totalCandidates: number; counts: Record<string, number>; candidates: Array<{ slug: string; disposition: string }> };

  assert.equal(inventory.totalCandidates, 145);
  assert.deepEqual(inventory.counts, {
    "eligible-needs-evidence": 6,
    excluded: 4,
    published: 71,
    "uncertain-eligibility": 3,
    "verified-ready": 61,
  });
  assert.equal(new Set(inventory.candidates.map((record) => record.slug)).size, 145);
  assert.equal(inventory.candidates.filter((record) => record.disposition === "verified-ready").length, 61);
});

test("Batch 1 payload is exactly allowlisted and plans 15 inserts with Portsmouth reuse", () => {
  const state = emptyState();
  state.sites.push({
    id: "site-victory",
    slug: "portsmouth-historic-dockyard",
    name: "Portsmouth Historic Dockyard",
    canonicalDigest: "existing-enriched-site-remains-out-of-scope",
  });

  const plan = planCatalogInsertion(batch1CatalogInsertion, state);

  assert.equal(batch1CatalogInsertion.expectedProjectRef, "ddsyfvmbxowseykvyozf");
  assert.deepEqual(plan.reusedSiteSlugs, ["portsmouth-historic-dockyard"]);
  assert.equal(plan.siteInserts.length, 4);
  assert.equal(plan.shipInserts.length, 11);
  assert.equal(plan.writeCount, 15);
  assert.equal(plan.skippedSiteSlugs.length, 0);
  assert.equal(plan.skippedShipSlugs.length, 0);
  assert.ok(batch1CatalogInsertion.sites.every((site) => site.address?.trim()));
  assert.ok(batch1CatalogInsertion.sites.every((site) => site.heroImageUrl === getCatalogHeroImagePath("museumSite", site.slug)));
  assert.ok(batch1CatalogInsertion.ships.every((ship) => ship.heroImageUrl === getCatalogHeroImagePath("ship", ship.slug)));
  assert.ok(
    [...batch1CatalogInsertion.sites, ...batch1CatalogInsertion.ships]
      .every((record) => record.openStatus === OpenStatus.UNKNOWN || (record.statusUpdatedAt && record.statusSourceUrl)),
  );
  assert.ok(!batch1CatalogInsertion.ships.some((ship) => ship.slug === "us-brig-niagara"));
  assert.ok(!batch1CatalogInsertion.sites.some((site) => site.slug === "portsmouth-historic-dockyard"));
});

test("Batch 1 canonical names retain approved searchable aliases and seasonal status context", () => {
  const ships = new Map(batch1CatalogInsertion.ships.map((ship) => [ship.slug, ship]));

  assert.equal(ships.get("hms-ocelot")?.name, "HM Submarine Ocelot");
  assert.deepEqual(ships.get("hms-ocelot")?.alternateNames, ["HMS Ocelot"]);
  assert.equal(ships.get("hmas-vampire")?.name, "HMAS Vampire (II)");
  assert.deepEqual(ships.get("hmas-vampire")?.alternateNames, ["HMAS Vampire"]);
  assert.equal(ships.get("js-akishio")?.name, "Akishio (SS-579)");
  assert.deepEqual(ships.get("js-akishio")?.alternateNames, ["JS Akishio", "Akishio"]);

  for (const slug of ["hms-cavalier", "hms-ocelot", "hms-gannet-1878", "uss-cassin-young"]) {
    const ship = ships.get(slug);
    assert.equal(ship?.openStatus, OpenStatus.TEMPORARILY_CLOSED, slug);
    assert.match(ship?.sourceNotes ?? "", /seasonal/i, slug);
  }
});

test("Batch 2 payload is exactly allowlisted and plans 26 inserts with Maritiman reuse", () => {
  const state = emptyState();
  state.sites.push({
    id: "site-maritiman",
    slug: "maritiman",
    name: "Maritiman",
    canonicalDigest: "existing-enriched-site-remains-out-of-scope",
  });

  const plan = planCatalogInsertion(batch2CatalogInsertion, state);

  assert.equal(batch2CatalogInsertion.expectedProjectRef, "ddsyfvmbxowseykvyozf");
  assert.deepEqual(plan.reusedSiteSlugs, ["maritiman"]);
  assert.equal(plan.siteInserts.length, 11);
  assert.equal(plan.shipInserts.length, 15);
  assert.equal(plan.writeCount, 26);
  assert.equal(plan.skippedSiteSlugs.length, 0);
  assert.equal(plan.skippedShipSlugs.length, 0);
  assert.ok(batch2CatalogInsertion.sites.every((site) => site.address?.trim()));
  assert.ok(batch2CatalogInsertion.sites.every((site) => site.heroImageUrl === getCatalogHeroImagePath("museumSite", site.slug)));
  assert.ok(batch2CatalogInsertion.ships.every((ship) => ship.heroImageUrl === getCatalogHeroImagePath("ship", ship.slug)));
  assert.ok(
    [...batch2CatalogInsertion.sites, ...batch2CatalogInsertion.ships]
      .every((record) => record.openStatus === OpenStatus.UNKNOWN || (record.statusUpdatedAt && record.statusSourceUrl)),
  );
  assert.ok(!batch2CatalogInsertion.ships.some((ship) => ship.slug === "us-brig-niagara"));
  assert.ok(!batch2CatalogInsertion.sites.some((site) => site.slug === "maritiman"));
});

test("Batch 2 exceptions, aliases, classifications, and independent statuses remain explicit", () => {
  const ships = new Map(batch2CatalogInsertion.ships.map((ship) => [ship.slug, ship]));
  const sites = new Map(batch2CatalogInsertion.sites.map((site) => [site.slug, site]));

  assert.deepEqual(ships.get("ins-kursura")?.alternateNames, ["INS Kursura", "INS Kurusura"]);
  assert.equal(ships.get("ins-kursura")?.openStatus, OpenStatus.UNKNOWN);
  assert.equal(sites.get("ins-kursura-submarine-museum")?.openStatus, OpenStatus.UNKNOWN);
  assert.equal(ships.get("uss-drum")?.openStatus, OpenStatus.UNKNOWN);
  assert.equal(sites.get("uss-alabama-battleship-memorial-park")?.openStatus, OpenStatus.OPEN);
  assert.equal(ships.get("uss-laffey-dd-724")?.openStatus, OpenStatus.OPEN);
  assert.match(ships.get("uss-laffey-dd-724")?.sourceNotes ?? "", /supersedes.*maintenance-closure/i);
  assert.equal(ships.get("vasa")?.type, ShipType.SAILING_WARSHIP);
  assert.match(ships.get("vasa")?.summary ?? "", /rather than opened for boarding/i);
  assert.equal(ships.get("maille-breze")?.type, ShipType.DESTROYER);
  assert.equal(ships.get("maille-breze")?.typeLabel, "T 47-class destroyer escort");
  assert.equal(ships.get("georgios-averof")?.typeLabel, "Armoured cruiser");
  assert.equal(ships.get("hswms-nordkaparen")?.openStatus, OpenStatus.TEMPORARILY_CLOSED);
  assert.equal(ships.get("hswms-nordkaparen")?.siteSlug, "maritiman");
  assert.match(ships.get("hswms-nordkaparen")?.sourceNotes ?? "", /2027-03-26/);
});

test("Batch 2 shared sites and deterministic identities match the research manifest", () => {
  const manifest = JSON.parse(
    readFileSync("docs/research/global-catalog-expansion/batch-2/batch-2-manifest.json", "utf8"),
  ) as {
    museumSites: Array<{ proposedRecord: { id: string; slug: string; name: string } }>;
    ships: Array<{ proposedRecord: { id: string; slug: string; name: string; siteSlug: string } }>;
    validationExpectations: { plannedInserts: number; plannedUpdates: number; plannedDeletes: number };
  };

  assert.equal(manifest.museumSites.length, 11);
  assert.equal(manifest.ships.length, 15);
  assert.deepEqual(manifest.validationExpectations, {
    ...manifest.validationExpectations,
    plannedInserts: 26,
    plannedUpdates: 0,
    plannedDeletes: 0,
  });
  assert.deepEqual(
    manifest.museumSites.map(({ proposedRecord }) => [proposedRecord.id, proposedRecord.slug, proposedRecord.name]).sort(),
    batch2CatalogInsertion.sites.map((site) => [site.id, site.slug, site.name]).sort(),
  );
  assert.deepEqual(
    manifest.ships.map(({ proposedRecord }) => [proposedRecord.id, proposedRecord.slug, proposedRecord.name, proposedRecord.siteSlug]).sort(),
    batch2CatalogInsertion.ships.map((ship) => [ship.id, ship.slug, ship.name, ship.siteSlug]).sort(),
  );
  for (const { proposedRecord } of [...manifest.museumSites, ...manifest.ships]) {
    const payloadRecord = [...batch2CatalogInsertion.sites, ...batch2CatalogInsertion.ships]
      .find((record) => record.slug === proposedRecord.slug);
    assert.ok(payloadRecord, proposedRecord.slug);
    for (const [key, documentedValue] of Object.entries(proposedRecord)) {
      if (key === "heroImageUrl") continue;
      const payloadValue: unknown = payloadRecord[key as keyof typeof payloadRecord];
      assert.deepEqual(
        payloadValue instanceof Date ? payloadValue.toISOString() : payloadValue,
        documentedValue,
        `${proposedRecord.slug}.${key}`,
      );
    }
  }
  assert.equal(batch2CatalogInsertion.ships.filter((ship) => ship.siteSlug === "patriots-point").length, 2);
  assert.equal(batch2CatalogInsertion.ships.filter((ship) => ship.siteSlug === "intrepid-museum").length, 2);
  assert.equal(batch2CatalogInsertion.ships.filter((ship) => ship.siteSlug === "maritiman").length, 1);
  assert.ok(batch2CatalogInsertion.sites.every((site) => site.id === getCatalogSiteId(site.slug)));
  assert.ok(batch2CatalogInsertion.ships.every((ship) => ship.id === getCatalogShipId(ship.slug)));
});

test("realistic Prisma Decimal readback produces a zero-write Batch 2 plan", () => {
  const state = emptyState();
  state.sites.push({
    id: "existing-maritiman",
    slug: "maritiman",
    name: "Maritiman",
    canonicalDigest: "protected",
  });
  for (const site of batch2CatalogInsertion.sites) {
    state.sites.push({
      id: site.id,
      slug: site.slug,
      name: site.name,
      canonicalDigest: getCanonicalSiteDigest({
        ...site,
        latitude: new Prisma.Decimal(site.latitude).toDecimalPlaces(6).toString(),
        longitude: new Prisma.Decimal(site.longitude).toDecimalPlaces(6).toString(),
      }),
    });
  }
  for (const ship of batch2CatalogInsertion.ships) {
    state.ships.push({
      id: ship.id,
      slug: ship.slug,
      name: ship.name,
      siteSlug: ship.siteSlug,
      canonicalDigest: getCanonicalDigest(ship),
    });
  }

  const plan = planCatalogInsertion(batch2CatalogInsertion, state);
  assert.equal(plan.writeCount, 0);
  assert.equal(plan.skippedSiteSlugs.length, 11);
  assert.equal(plan.skippedShipSlugs.length, 15);
});

test("Batch 3 payload is exactly allowlisted and plans 32 inserts", () => {
  const plan = planCatalogInsertion(batch3CatalogInsertion, emptyState());

  assert.equal(batch3CatalogInsertion.expectedProjectRef, "ddsyfvmbxowseykvyozf");
  assert.deepEqual(plan.reusedSiteSlugs, []);
  assert.equal(plan.siteInserts.length, 15);
  assert.equal(plan.shipInserts.length, 17);
  assert.equal(plan.writeCount, 32);
  assert.equal(plan.skippedSiteSlugs.length, 0);
  assert.equal(plan.skippedShipSlugs.length, 0);
  assert.ok(batch3CatalogInsertion.sites.every((site) => site.address?.trim()));
  assert.ok(batch3CatalogInsertion.sites.every((site) => site.heroImageUrl === getCatalogHeroImagePath("museumSite", site.slug)));
  assert.ok(batch3CatalogInsertion.ships.every((ship) => ship.heroImageUrl === getCatalogHeroImagePath("ship", ship.slug)));
  assert.ok(
    [...batch3CatalogInsertion.sites, ...batch3CatalogInsertion.ships]
      .every((record) => record.openStatus === OpenStatus.UNKNOWN || (record.statusUpdatedAt && record.statusSourceUrl)),
  );
  assert.ok(!batch3CatalogInsertion.ships.some((ship) => ["us-brig-niagara", "ins-mivtach"].includes(ship.slug)));
});

test("Batch 3 exceptions, shared sites, Unicode identities, and statuses remain explicit", () => {
  const ships = new Map(batch3CatalogInsertion.ships.map((ship) => [ship.slug, ship]));
  const sites = new Map(batch3CatalogInsertion.sites.map((site) => [site.slug, site]));

  assert.equal(ships.get("hmas-ovens")?.openStatus, OpenStatus.TEMPORARILY_CLOSED);
  assert.equal(ships.get("hmas-ovens")?.statusSourceUrl, "https://museum.wa.gov.au/museums/maritime/index.html");
  assert.match(ships.get("hmas-ovens")?.sourceNotes ?? "", /no reopening date/i);
  assert.equal(sites.get("wa-maritime-museum")?.openStatus, OpenStatus.OPEN);
  assert.equal(ships.get("bap-abtao")?.openStatus, OpenStatus.UNKNOWN);
  assert.equal(ships.get("orp-blyskawica")?.openStatus, OpenStatus.TEMPORARILY_CLOSED);
  assert.match(ships.get("orp-blyskawica")?.sourceNotes ?? "", /2027-03-31/);
  assert.match(ships.get("orp-blyskawica")?.sourceNotes ?? "", /upper deck only/);
  assert.match(ships.get("orp-blyskawica")?.sourceNotes ?? "", /not shore-only exterior viewing/);
  assert.equal(ships.get("orp-blyskawica")?.name, "ORP Błyskawica");
  assert.equal(ships.get("hdms-saelen")?.name, "HDMS Sælen");
  assert.equal(ships.get("huascar")?.name, "Huáscar");
  assert.equal(ships.get("huascar")?.type, ShipType.OTHER);
  assert.equal(ships.get("hdms-sehested")?.type, ShipType.MISSILE_BOAT);
  assert.equal(ships.get("ins-gal")?.openStatus, OpenStatus.UNKNOWN);
  assert.equal(ships.get("riachuelo-s22")?.siteSlug, "espaco-cultural-da-marinha");
  assert.equal(batch3CatalogInsertion.ships.filter((ship) => ship.siteSlug === "museum-ships-holmen").length, 3);
  assert.equal(sites.get("museum-ships-holmen")?.city, "Copenhagen");
  assert.equal(sites.get("museum-ships-holmen")?.address, "Elefanten 2, 1439 Copenhagen K, Denmark");
  for (const slug of ["hdms-peder-skram", "hdms-saelen", "hdms-sehested"]) {
    assert.equal(ships.get(slug)?.siteSlug, "museum-ships-holmen");
    assert.equal(ships.get(slug)?.openStatus, OpenStatus.UNKNOWN);
  }
  assert.ok(batch3CatalogInsertion.sites.every((site) => site.id === getCatalogSiteId(site.slug)));
  assert.ok(batch3CatalogInsertion.ships.every((ship) => ship.id === getCatalogShipId(ship.slug)));
});

test("Batch 3 deterministic identities match the research manifest", () => {
  const manifest = JSON.parse(
    readFileSync("docs/research/global-catalog-expansion/batch-3/batch-3-manifest.json", "utf8"),
  ) as {
    museumSites: Array<{ proposedRecord: { id: string; slug: string; name: string } }>;
    ships: Array<{ proposedRecord: { id: string; slug: string; name: string; siteSlug: string } }>;
    validationExpectations: { plannedInserts: number; plannedUpdates: number; plannedDeletes: number };
  };

  assert.equal(manifest.museumSites.length, 15);
  assert.equal(manifest.ships.length, 17);
  assert.equal(manifest.validationExpectations.plannedInserts, 32);
  assert.equal(manifest.validationExpectations.plannedUpdates, 0);
  assert.equal(manifest.validationExpectations.plannedDeletes, 0);
  assert.deepEqual(
    manifest.museumSites.map(({ proposedRecord }) => [proposedRecord.id, proposedRecord.slug, proposedRecord.name]).sort(),
    batch3CatalogInsertion.sites.map((site) => [site.id, site.slug, site.name]).sort(),
  );
  assert.deepEqual(
    manifest.ships.map(({ proposedRecord }) => [proposedRecord.id, proposedRecord.slug, proposedRecord.name, proposedRecord.siteSlug]).sort(),
    batch3CatalogInsertion.ships.map((ship) => [ship.id, ship.slug, ship.name, ship.siteSlug]).sort(),
  );
});

test("realistic Prisma Decimal readback produces a zero-write Batch 3 plan", () => {
  const state = emptyState();
  for (const site of batch3CatalogInsertion.sites) {
    state.sites.push({
      id: site.id,
      slug: site.slug,
      name: site.name,
      canonicalDigest: getCanonicalSiteDigest({
        ...site,
        latitude: new Prisma.Decimal(site.latitude).toDecimalPlaces(6).toString(),
        longitude: new Prisma.Decimal(site.longitude).toDecimalPlaces(6).toString(),
      }),
    });
  }
  for (const ship of batch3CatalogInsertion.ships) {
    state.ships.push({
      id: ship.id,
      slug: ship.slug,
      name: ship.name,
      siteSlug: ship.siteSlug,
      canonicalDigest: getCanonicalDigest(ship),
    });
  }

  const plan = planCatalogInsertion(batch3CatalogInsertion, state);
  assert.equal(plan.writeCount, 0);
  assert.equal(plan.skippedSiteSlugs.length, 15);
  assert.equal(plan.skippedShipSlugs.length, 17);
});

test("Batch 4 payload is exactly allowlisted and plans 35 inserts", () => {
  const plan = planCatalogInsertion(batch4CatalogInsertion, emptyState());

  assert.equal(batch4CatalogInsertion.expectedProjectRef, "ddsyfvmbxowseykvyozf");
  assert.deepEqual(plan.reusedSiteSlugs, []);
  assert.equal(plan.siteInserts.length, 16);
  assert.equal(plan.shipInserts.length, 19);
  assert.equal(plan.writeCount, 35);
  assert.equal(plan.skippedSiteSlugs.length, 0);
  assert.equal(plan.skippedShipSlugs.length, 0);
  assert.ok(batch4CatalogInsertion.sites.every((site) => site.address?.trim()));
  assert.ok(batch4CatalogInsertion.sites.every((site) => site.heroImageUrl === getCatalogHeroImagePath("museumSite", site.slug)));
  assert.ok(batch4CatalogInsertion.ships.every((ship) => ship.heroImageUrl === getCatalogHeroImagePath("ship", ship.slug)));
  assert.ok(
    [...batch4CatalogInsertion.sites, ...batch4CatalogInsertion.ships]
      .every((record) => record.openStatus === OpenStatus.UNKNOWN || (record.statusUpdatedAt && record.statusSourceUrl)),
  );
  assert.ok(!batch4CatalogInsertion.ships.some((ship) => ["us-brig-niagara", "p-913-zeta"].includes(ship.slug)));
});

test("Batch 4 seasonal, uncertain, memorial, identity, and shared-site decisions remain explicit", () => {
  const ships = new Map(batch4CatalogInsertion.ships.map((ship) => [ship.slug, ship]));
  const sites = new Map(batch4CatalogInsertion.sites.map((site) => [site.slug, site]));

  for (const slug of ["hmcs-haida", "hmcs-onondaga", "vesikko"]) {
    assert.equal(ships.get(slug)?.openStatus, OpenStatus.TEMPORARILY_CLOSED, slug);
  }
  assert.equal(ships.get("hnoms-narvik-f304")?.openStatus, OpenStatus.UNKNOWN);
  assert.equal(ships.get("hnoms-narvik-f304")?.siteSlug, "knm-narvik-museum-ship");
  assert.equal(sites.get("knm-narvik-museum-ship")?.openStatus, OpenStatus.UNKNOWN);
  assert.match(sites.get("knm-narvik-museum-ship")?.sourceNotes ?? "", /separately owned and operated/i);
  assert.equal(ships.get("htms-prasae-pf-2")?.openStatus, OpenStatus.MEMORIAL_ONLY);
  assert.match(ships.get("htms-prasae-pf-2")?.sourceNotes ?? "", /onboard access is not established/i);
  assert.equal(ships.get("ara-uruguay")?.siteSlug, "ara-uruguay-museum-ship");
  assert.match(ships.get("ara-uruguay")?.sourceNotes ?? "", /distinct from ARA Presidente Sarmiento/i);
  assert.equal(batch4CatalogInsertion.ships.filter((ship) => ship.siteSlug === "independence-seaport-museum").length, 2);
  assert.equal(batch4CatalogInsertion.ships.filter((ship) => ship.siteSlug === "cacilhas-naval-museum-centre").length, 2);
  assert.equal(batch4CatalogInsertion.ships.filter((ship) => ship.siteSlug === "izmit-museum-ships").length, 2);
  assert.equal(ships.get("m52-suduvis")?.name, "M52 Sūduvis");
  assert.equal(ships.get("tcg-hizirreis-s342")?.name, "TCG Hızırreis (S342)");
  assert.ok(batch4CatalogInsertion.sites.every((site) => site.id === getCatalogSiteId(site.slug)));
  assert.ok(batch4CatalogInsertion.ships.every((ship) => ship.id === getCatalogShipId(ship.slug)));
});

test("Batch 4 deterministic identities match the research manifest", () => {
  const manifest = JSON.parse(
    readFileSync("docs/research/global-catalog-expansion/batch-4/batch-4-manifest.json", "utf8"),
  ) as {
    museumSites: Array<{ proposedRecord: { id: string; slug: string; name: string } }>;
    ships: Array<{ proposedRecord: { id: string; slug: string; name: string; siteSlug: string } }>;
    widerInventoryCheck: { slug: string; disposition: string };
    validationExpectations: { plannedInserts: number; plannedUpdates: number; plannedDeletes: number };
  };

  assert.equal(manifest.museumSites.length, 16);
  assert.equal(manifest.ships.length, 19);
  assert.equal(manifest.validationExpectations.plannedInserts, 35);
  assert.equal(manifest.validationExpectations.plannedUpdates, 0);
  assert.equal(manifest.validationExpectations.plannedDeletes, 0);
  assert.equal(manifest.widerInventoryCheck.slug, "p-913-zeta");
  assert.equal(manifest.widerInventoryCheck.disposition, "eligible-research-only-not-batch-4");
  assert.deepEqual(
    manifest.museumSites.map(({ proposedRecord }) => [proposedRecord.id, proposedRecord.slug, proposedRecord.name]).sort(),
    batch4CatalogInsertion.sites.map((site) => [site.id, site.slug, site.name]).sort(),
  );
  assert.deepEqual(
    manifest.ships.map(({ proposedRecord }) => [proposedRecord.id, proposedRecord.slug, proposedRecord.name, proposedRecord.siteSlug]).sort(),
    batch4CatalogInsertion.ships.map((ship) => [ship.id, ship.slug, ship.name, ship.siteSlug]).sort(),
  );
});

test("realistic Prisma Decimal readback produces a zero-write Batch 4 plan", () => {
  const state = emptyState();
  for (const site of batch4CatalogInsertion.sites) {
    state.sites.push({
      id: site.id,
      slug: site.slug,
      name: site.name,
      canonicalDigest: getCanonicalSiteDigest({
        ...site,
        latitude: new Prisma.Decimal(site.latitude).toDecimalPlaces(6).toString(),
        longitude: new Prisma.Decimal(site.longitude).toDecimalPlaces(6).toString(),
      }),
    });
  }
  for (const ship of batch4CatalogInsertion.ships) {
    state.ships.push({
      id: ship.id,
      slug: ship.slug,
      name: ship.name,
      siteSlug: ship.siteSlug,
      canonicalDigest: getCanonicalDigest(ship),
    });
  }

  const plan = planCatalogInsertion(batch4CatalogInsertion, state);
  assert.equal(plan.writeCount, 0);
  assert.equal(plan.skippedSiteSlugs.length, 16);
  assert.equal(plan.skippedShipSlugs.length, 19);
});

test("Basic Ship and MuseumSite pages omit unavailable sections and retain placeholder fallbacks", () => {
  const shipPage = readFileSync("app/ships/[slug]/page.tsx", "utf8");
  const sitePage = readFileSync("app/sites/[slug]/page.tsx", "utf8");

  assert.match(shipPage, /ship\.heroImageUrl \?\? "\/placeholder-ship\.svg"/);
  assert.match(shipPage, /const showVisitStatus = Boolean\(ship\.openStatus\)/);
  assert.match(shipPage, /ship\.openStatus === "UNKNOWN" \? "Status not confirmed"/);
  assert.match(shipPage, /hasText\(ship\.whyVisit\)/);
  assert.match(shipPage, /hasText\(ship\.history\)/);
  assert.match(shipPage, /technicalRows\.length > 0/);
  assert.match(sitePage, /site\.heroImageUrl \?\? "\/placeholder-site\.svg"/);
  assert.match(sitePage, /const showVisitStatus = Boolean\(site\.openStatus\)/);
  assert.match(sitePage, /site\.openStatus === "UNKNOWN" \? "Status not confirmed"/);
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
      canonicalDigest: getCanonicalSiteDigest(site),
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

test("controlled catalog insertion allows thirty seconds for transaction execution", () => {
  assert.deepEqual(CATALOG_INSERTION_TRANSACTION_OPTIONS, { timeout: 30_000 });
  assert.equal("maxWait" in CATALOG_INSERTION_TRANSACTION_OPTIONS, false);
});

test("MuseumSite canonical coordinates treat equivalent schema-scale decimals equally", () => {
  const site = batch1CatalogInsertion.sites[0];
  const equivalent = {
    ...site,
    latitude: "51.3920",
    longitude: "-0.529500",
  };

  assert.equal(normalizeCatalogCoordinate("51.3920"), "51.392");
  assert.equal(normalizeCatalogCoordinate("-0.529500"), "-0.5295");
  assert.equal(
    getCanonicalSiteDigest(equivalent),
    getCanonicalSiteDigest({
      ...equivalent,
      latitude: new Prisma.Decimal("51.3920").toDecimalPlaces(6).toString(),
      longitude: new Prisma.Decimal("-0.529500").toDecimalPlaces(6).toString(),
    }),
  );
});

test("MuseumSite canonical coordinates reject materially different values", () => {
  const site = batch1CatalogInsertion.sites[0];
  assert.notEqual(
    getCanonicalSiteDigest({ ...site, latitude: "51.3920" }),
    getCanonicalSiteDigest({
      ...site,
      latitude: new Prisma.Decimal("51.393").toDecimalPlaces(6).toString(),
    }),
  );
});

test("schema-equivalent optional absence compares equally without weakening other fields", () => {
  const site = batch1CatalogInsertion.sites[0];
  const { address: _address, ...withoutAddress } = site;
  void _address;
  assert.equal(
    getCanonicalSiteDigest(withoutAddress),
    getCanonicalSiteDigest({ ...withoutAddress, address: undefined }),
  );
  assert.notEqual(
    getCanonicalSiteDigest(withoutAddress),
    getCanonicalSiteDigest({ ...withoutAddress, name: `${withoutAddress.name} changed` }),
  );
});

test("existing MuseumSite identity conflicts remain rejected after coordinate normalization", () => {
  const site = batch1CatalogInsertion.sites[0];
  const state = emptyState();
  state.sites.push(
    {
      id: "existing-portsmouth",
      slug: "portsmouth-historic-dockyard",
      name: "Portsmouth Historic Dockyard",
      canonicalDigest: "protected",
    },
    {
      id: site.id,
      slug: site.slug,
      name: site.name,
      canonicalDigest: getCanonicalSiteDigest({ ...site, latitude: "51.393" }),
    },
  );
  assert.throws(() => planCatalogInsertion(batch1CatalogInsertion, state), /MuseumSite identity collision/);
});

test("realistic Prisma Decimal readback produces a zero-write Batch 1 plan", () => {
  const state = emptyState();
  state.sites.push({
    id: "existing-portsmouth",
    slug: "portsmouth-historic-dockyard",
    name: "Portsmouth Historic Dockyard",
    canonicalDigest: "protected",
  });
  for (const site of batch1CatalogInsertion.sites) {
    const readback = {
      ...site,
      latitude: new Prisma.Decimal(site.latitude).toDecimalPlaces(6).toString(),
      longitude: new Prisma.Decimal(site.longitude).toDecimalPlaces(6).toString(),
    };
    state.sites.push({
      id: site.id,
      slug: site.slug,
      name: site.name,
      canonicalDigest: getCanonicalSiteDigest(readback),
    });
  }
  for (const ship of batch1CatalogInsertion.ships) {
    state.ships.push({
      id: ship.id,
      slug: ship.slug,
      name: ship.name,
      siteSlug: ship.siteSlug,
      canonicalDigest: getCanonicalDigest(ship),
    });
  }

  const plan = planCatalogInsertion(batch1CatalogInsertion, state);
  assert.equal(plan.writeCount, 0);
  assert.equal(plan.skippedSiteSlugs.length, 4);
  assert.equal(plan.skippedShipSlugs.length, 11);
  assert.equal(
    batch1CatalogInsertion.ships.filter((ship) => ship.siteSlug === "portsmouth-historic-dockyard").length,
    3,
  );
  assert.ok(batch1CatalogInsertion.sites.every((site) => site.id === getCatalogSiteId(site.slug)));
  assert.ok(batch1CatalogInsertion.ships.every((ship) => ship.id === getCatalogShipId(ship.slug)));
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
