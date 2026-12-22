import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { Prisma, PrismaClient } from "@prisma/client";
import { developmentProject, loadDevelopmentEnv } from "./development-env";
import { ships, sites } from "../prisma/seed-data";
import { getShipEnrichmentData, getSiteEnrichmentData } from "../prisma/seed-mappings";
import { mapShipType } from "../prisma/ship-type-mapping";
import { getCatalogShipId, getCatalogSiteId, validateCatalogInsertionBatch } from "../prisma/catalog-insertion";
import credits from "../content/image-attributions.json";
import { batch1CatalogInsertion as batch1 } from "../prisma/catalog-insertion-batch-1";
import { batch2CatalogInsertion as batch2 } from "../prisma/catalog-insertion-batch-2";
import { batch3CatalogInsertion as batch3 } from "../prisma/catalog-insertion-batch-3";
import { batch4CatalogInsertion as batch4 } from "../prisma/catalog-insertion-batch-4";
import { batch5CatalogInsertion as batch5 } from "../prisma/catalog-insertion-batch-5";
import { batch6CatalogInsertion as batch6 } from "../prisma/catalog-insertion-batch-6";
import { batch7CatalogInsertion as batch7 } from "../prisma/catalog-insertion-batch-7";
import { batch8CatalogInsertion as batch8 } from "../prisma/catalog-insertion-batch-8";
import { batch9CatalogInsertion as batch9 } from "../prisma/catalog-insertion-batch-9";

const batches = [batch1, batch2, batch3, batch4, batch5, batch6, batch7, batch8, batch9];

function catalog() {
  // Validate the historical manifests unchanged. Their execution targets are never used.
  batches.forEach(validateCatalogInsertionBatch);
  const museums = [
    ...sites.map(site => ({
      id: getCatalogSiteId(site.slug), slug: site.slug, name: site.name, summary: site.summary,
      city: site.city, country: site.country, latitude: site.coordinates[0].toFixed(6),
      longitude: site.coordinates[1].toFixed(6), heroImageUrl: site.image, ...getSiteEnrichmentData(site),
    })),
    ...batches.flatMap(batch => batch.sites),
  ];
  const vessels = [
    ...ships.map(ship => ({
      id: getCatalogShipId(ship.slug), slug: ship.slug, name: ship.name, summary: ship.summary,
      type: mapShipType(ship.type), typeLabel: ship.type, nation: ship.country, country: ship.country,
      shipClass: ship.className ?? null, launchedYear: ship.launched ?? null,
      heroImageUrl: ship.image, siteId: getCatalogSiteId(ship.siteSlug), ...getShipEnrichmentData(ship),
    })),
    ...batches.flatMap(batch => batch.ships.map(({ siteSlug, ...ship }) => ({
      ...ship, siteId: getCatalogSiteId(siteSlug),
    }))),
  ];
  const used = new Set(vessels.map(ship => ship.siteId));
  assert.equal(used.size, museums.length, "Unknown or empty sites");
  for (const site of museums) assert(used.has(site.id), site.slug);
  const images = new Set<string>();
  for (const [kind, records, count] of [["site", museums, 99], ["ship", vessels, 132]] as const) {
    assert.equal(records.length, count);
    assert.equal(new Set(records.map(row => row.slug)).size, count, "Duplicate slug");
    assert.equal(new Set(records.map(row => row.id)).size, count, "Duplicate ID");
    let photos = 0;
    for (const { slug, heroImageUrl: path } of records) {
      assert(existsSync("public" + path), slug);
      if (path === `/placeholder-${kind}.svg`) continue;
      const credit = credits[path as keyof typeof credits];
      assert(credit?.entitySlug === slug && credit.creator && credit.licenseName && credit.sourcePageUrl, slug);
      images.add(path);
      photos++;
    }
    console.log(kind, count, "photos", photos, "placeholders", count - photos);
  }
  assert.equal(images.size, Object.keys(credits).length, "Unmatched image credits");
  return { museums, vessels };
}

type Catalog = ReturnType<typeof catalog>;

async function inspect(tx: Prisma.TransactionClient, expected: Catalog) {
  const museums = await tx.museumSite.findMany();
  const vessels = await tx.ship.findMany();
  if (!museums.length && !vessels.length) return "empty";

  // Compare every supplied field, including image paths, dates, JSON and associations.
  for (const [actual, source] of [[museums, expected.museums], [vessels, expected.vessels]] as const) {
    assert.equal(actual.length, source.length, "Unexpected catalog size");
    const byId = new Map<string, Record<string, unknown>>(actual.map(row => [row.id, row]));
    for (const record of source) {
      const row = byId.get(record.id);
      assert(row, record.slug);
      for (const [field, value] of Object.entries(record)) {
        if (value === undefined) continue;
        const stored: unknown = row[field];
        assert.deepEqual(stored instanceof Prisma.Decimal ? stored.toFixed(6) : stored, value, record.slug + "." + field);
      }
    }
  }
  return "complete";
}

async function main() {
  const env = loadDevelopmentEnv();
  assert.equal(developmentProject, "djxhoinbjqwrksgguvnz");
  const args = process.argv.slice(2);
  assert(args.length === 0 || (args.length === 1 && ["--dry-run", "--apply"].includes(args[0])));
  const data = catalog();
  const db = new PrismaClient({ datasourceUrl: env.DIRECT_URL });
  try {
    await db.$transaction(async tx => {
      const [access] = await tx.$queryRaw<{ safe: boolean }[]>`
        SELECT count(*) = 4 AND bool_and(c.relrowsecurity AND NOT (
          has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
          OR has_any_column_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE')
        )) AS safe
        FROM pg_class c CROSS JOIN pg_roles r
        WHERE c.relnamespace = 'public'::regnamespace AND c.relname IN ('Ship','MuseumSite')
          AND r.rolname IN ('anon','authenticated')`;
      assert(access.safe, "Check development Data API grants and RLS first");
      const state = await inspect(tx, data);
      console.log("Validated", developmentProject, state, "planned inserts", state === "empty" ? 231 : 0);
      if (state === "complete" || args[0] !== "--apply") return;
      await tx.museumSite.createMany({ data: data.museums });
      await tx.ship.createMany({ data: data.vessels });
      assert.equal(await inspect(tx, data), "complete");
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 60000 });
    console.log(args[0] === "--apply" ? "Transaction complete" : "Dry run complete");
  } finally {
    await db.$disconnect();
  }
}

main().catch(error => {
  console.error("Catalog initialization stopped", error instanceof assert.AssertionError
    ? error.message.split("\n")[0] : error.code ?? "Check development connectivity and schema");
  process.exitCode = 1;
});
