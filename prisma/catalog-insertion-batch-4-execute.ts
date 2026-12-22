import "../scripts/require-development";
import { PrismaClient } from "@prisma/client";

import { batch4CatalogInsertion } from "./catalog-insertion-batch-4";
import {
  assertDatabaseProjectIdentity,
  executeCatalogInsertion,
  planCatalogInsertion,
} from "./catalog-insertion";
import { createPrismaCatalogInsertionAdapter } from "./prisma-catalog-insertion-adapter";

const EXPECTED_BEFORE = {
  sites: 37,
  ships: 52,
  profiles: 3,
  posts: 18,
  comments: 20,
  tags: 6,
  proposals: 0,
} as const;

const EXPECTED_AFTER = {
  ...EXPECTED_BEFORE,
  sites: 53,
  ships: 71,
} as const;

const assertEqual = (actual: unknown, expected: unknown, label: string) => {
  if (actual !== expected) throw new Error(`${label}: expected ${String(expected)}, received ${String(actual)}.`);
};

const readCounts = async (prisma: PrismaClient) => {
  const [sites, ships, profiles, posts, comments, tags, proposals] = await Promise.all([
    prisma.museumSite.count(),
    prisma.ship.count(),
    prisma.userProfile.count(),
    prisma.post.count(),
    prisma.comment.count(),
    prisma.postTag.count(),
    prisma.editProposal.count(),
  ]);
  return { sites, ships, profiles, posts, comments, tags, proposals };
};

const assertCounts = (
  actual: Awaited<ReturnType<typeof readCounts>>,
  expected: Record<keyof Awaited<ReturnType<typeof readCounts>>, number>,
  label: string,
) => {
  for (const [key, value] of Object.entries(expected)) {
    assertEqual(actual[key as keyof typeof actual], value, `${label} ${key} count`);
  }
};

const main = async () => {
  const databaseUrl = process.env.DATABASE_URL;
  const directUrl = process.env.DIRECT_URL;
  if (!databaseUrl || !directUrl) throw new Error("Batch 4 execution requires both DATABASE_URL and DIRECT_URL.");
  assertDatabaseProjectIdentity([databaseUrl, directUrl], batch4CatalogInsertion.expectedProjectRef);

  const prisma = new PrismaClient();
  try {
    const adapter = createPrismaCatalogInsertionAdapter(prisma, batch4CatalogInsertion);
    const [beforeState, beforeCounts] = await Promise.all([adapter.readState(), readCounts(prisma)]);
    assertCounts(beforeCounts, EXPECTED_BEFORE, "Pre-insertion");

    const dryRun = planCatalogInsertion(batch4CatalogInsertion, beforeState);
    assertEqual(dryRun.siteInserts.length, 16, "Dry-run MuseumSite inserts");
    assertEqual(dryRun.shipInserts.length, 19, "Dry-run Ship inserts");
    assertEqual(dryRun.writeCount, 35, "Dry-run total inserts");
    assertEqual(dryRun.skippedSiteSlugs.length, 0, "Dry-run skipped MuseumSites");
    assertEqual(dryRun.skippedShipSlugs.length, 0, "Dry-run skipped Ships");

    const result = await executeCatalogInsertion(adapter, batch4CatalogInsertion, {
      databaseUrls: [databaseUrl, directUrl],
    });
    assertEqual(result.plan.siteInserts.length, 16, "Transaction MuseumSite inserts");
    assertEqual(result.plan.shipInserts.length, 19, "Transaction Ship inserts");
    assertEqual(result.plan.writeCount, 35, "Transaction total inserts");
    assertEqual(result.repeatPlan.writeCount, 0, "Second-run planned writes");

    const [afterState, afterCounts, insertedSites, insertedShips] = await Promise.all([
      adapter.readState(),
      readCounts(prisma),
      prisma.museumSite.findMany({
        where: { slug: { in: batch4CatalogInsertion.sites.map((site) => site.slug) } },
        select: { id: true, slug: true },
        orderBy: { slug: "asc" },
      }),
      prisma.ship.findMany({
        where: { slug: { in: batch4CatalogInsertion.ships.map((ship) => ship.slug) } },
        select: { id: true, slug: true, site: { select: { slug: true } } },
        orderBy: { slug: "asc" },
      }),
    ]);

    assertCounts(afterCounts, EXPECTED_AFTER, "Post-insertion");
    assertEqual(afterState.catalogIsolationDigest, beforeState.catalogIsolationDigest, "Out-of-scope catalog fingerprint");
    assertEqual(afterState.communityIsolationDigest, beforeState.communityIsolationDigest, "Community fingerprint");
    assertEqual(insertedSites.length, 16, "Inserted MuseumSite readback count");
    assertEqual(insertedShips.length, 19, "Inserted Ship readback count");

    for (const site of batch4CatalogInsertion.sites) {
      const persisted = insertedSites.find((candidate) => candidate.slug === site.slug);
      if (!persisted || persisted.id !== site.id) throw new Error(`MuseumSite readback mismatch: ${site.slug}.`);
    }
    for (const ship of batch4CatalogInsertion.ships) {
      const persisted = insertedShips.find((candidate) => candidate.slug === ship.slug);
      if (!persisted || persisted.id !== ship.id || persisted.site.slug !== ship.siteSlug) {
        throw new Error(`Ship readback mismatch: ${ship.slug}.`);
      }
    }

    console.log(JSON.stringify({
      mode: "controlled-batch-4-insertion",
      projectRef: batch4CatalogInsertion.expectedProjectRef,
      snapshotPath: result.snapshotPath,
      firstRun: {
        museumSiteInserts: result.plan.siteInserts.length,
        shipInserts: result.plan.shipInserts.length,
        inserts: result.plan.writeCount,
        updates: 0,
        deletes: 0,
      },
      secondRun: { inserts: result.repeatPlan.writeCount, updates: 0, deletes: 0 },
      counts: { before: beforeCounts, after: afterCounts },
      fingerprints: {
        outOfScopeCatalog: { before: beforeState.catalogIsolationDigest, after: afterState.catalogIsolationDigest },
        community: { before: beforeState.communityIsolationDigest, after: afterState.communityIsolationDigest },
      },
      insertedSites,
      insertedShips,
    }, null, 2));
  } finally {
    await prisma.$disconnect();
  }
};

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
