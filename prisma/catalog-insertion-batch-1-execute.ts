import "../scripts/require-development";
import { PrismaClient } from "@prisma/client";

import { batch1CatalogInsertion } from "./catalog-insertion-batch-1";
import {
  assertDatabaseProjectIdentity,
  executeCatalogInsertion,
  getCanonicalDigest,
  planCatalogInsertion,
} from "./catalog-insertion";
import { createPrismaCatalogInsertionAdapter } from "./prisma-catalog-insertion-adapter";

const EXPECTED_BEFORE = {
  sites: 7,
  ships: 9,
  profiles: 3,
  posts: 18,
  comments: 20,
  tags: 6,
  proposals: 0,
} as const;

const EXPECTED_AFTER = {
  ...EXPECTED_BEFORE,
  sites: 11,
  ships: 20,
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

const readProtectedRecords = async (prisma: PrismaClient) => {
  const [portsmouth, victory] = await Promise.all([
    prisma.museumSite.findUnique({ where: { slug: "portsmouth-historic-dockyard" } }),
    prisma.ship.findUnique({ where: { slug: "hms-victory" } }),
  ]);
  if (!portsmouth || !victory) throw new Error("Portsmouth Historic Dockyard or HMS Victory is missing.");
  if (victory.siteId !== portsmouth.id) throw new Error("HMS Victory is not associated with Portsmouth Historic Dockyard.");
  return { portsmouth, victory };
};

const main = async () => {
  const databaseUrl = process.env.DATABASE_URL;
  const directUrl = process.env.DIRECT_URL;
  if (!databaseUrl || !directUrl) throw new Error("Batch 1 execution requires both DATABASE_URL and DIRECT_URL.");
  assertDatabaseProjectIdentity([databaseUrl, directUrl], batch1CatalogInsertion.expectedProjectRef);

  const prisma = new PrismaClient();
  try {
    const adapter = createPrismaCatalogInsertionAdapter(prisma, batch1CatalogInsertion);
    const [beforeState, beforeCounts, protectedBefore] = await Promise.all([
      adapter.readState(),
      readCounts(prisma),
      readProtectedRecords(prisma),
    ]);
    assertCounts(beforeCounts, EXPECTED_BEFORE, "Pre-insertion");

    const dryRun = planCatalogInsertion(batch1CatalogInsertion, beforeState);
    assertEqual(dryRun.siteInserts.length, 4, "Dry-run MuseumSite inserts");
    assertEqual(dryRun.shipInserts.length, 11, "Dry-run Ship inserts");
    assertEqual(dryRun.writeCount, 15, "Dry-run total inserts");
    assertEqual(dryRun.skippedSiteSlugs.length, 0, "Dry-run skipped MuseumSites");
    assertEqual(dryRun.skippedShipSlugs.length, 0, "Dry-run skipped Ships");

    const result = await executeCatalogInsertion(adapter, batch1CatalogInsertion, {
      databaseUrls: [databaseUrl, directUrl],
    });
    assertEqual(result.plan.siteInserts.length, 4, "Transaction MuseumSite inserts");
    assertEqual(result.plan.shipInserts.length, 11, "Transaction Ship inserts");
    assertEqual(result.plan.writeCount, 15, "Transaction total inserts");
    assertEqual(result.repeatPlan.writeCount, 0, "Second-run planned writes");

    const [afterState, afterCounts, protectedAfter, insertedSites, insertedShips] = await Promise.all([
      adapter.readState(),
      readCounts(prisma),
      readProtectedRecords(prisma),
      prisma.museumSite.findMany({
        where: { slug: { in: batch1CatalogInsertion.sites.map((site) => site.slug) } },
        select: { id: true, slug: true },
        orderBy: { slug: "asc" },
      }),
      prisma.ship.findMany({
        where: { slug: { in: batch1CatalogInsertion.ships.map((ship) => ship.slug) } },
        select: { id: true, slug: true, site: { select: { slug: true } } },
        orderBy: { slug: "asc" },
      }),
    ]);

    assertCounts(afterCounts, EXPECTED_AFTER, "Post-insertion");
    assertEqual(afterState.catalogIsolationDigest, beforeState.catalogIsolationDigest, "Out-of-scope catalog fingerprint");
    assertEqual(afterState.communityIsolationDigest, beforeState.communityIsolationDigest, "Community fingerprint");
    assertEqual(getCanonicalDigest(protectedAfter.portsmouth), getCanonicalDigest(protectedBefore.portsmouth), "Portsmouth record");
    assertEqual(getCanonicalDigest(protectedAfter.victory), getCanonicalDigest(protectedBefore.victory), "HMS Victory record");
    assertEqual(insertedSites.length, 4, "Inserted MuseumSite readback count");
    assertEqual(insertedShips.length, 11, "Inserted Ship readback count");

    for (const site of batch1CatalogInsertion.sites) {
      const persisted = insertedSites.find((candidate) => candidate.slug === site.slug);
      if (!persisted || persisted.id !== site.id) throw new Error(`MuseumSite readback mismatch: ${site.slug}.`);
    }
    for (const ship of batch1CatalogInsertion.ships) {
      const persisted = insertedShips.find((candidate) => candidate.slug === ship.slug);
      if (!persisted || persisted.id !== ship.id || persisted.site.slug !== ship.siteSlug) {
        throw new Error(`Ship readback mismatch: ${ship.slug}.`);
      }
    }

    console.log(JSON.stringify({
      mode: "controlled-batch-1-insertion",
      projectRef: batch1CatalogInsertion.expectedProjectRef,
      snapshotPath: result.snapshotPath,
      firstRun: {
        museumSiteInserts: result.plan.siteInserts.length,
        shipInserts: result.plan.shipInserts.length,
        inserts: result.plan.writeCount,
        updates: 0,
        deletes: 0,
      },
      secondRun: {
        inserts: result.repeatPlan.writeCount,
        updates: 0,
        deletes: 0,
      },
      counts: { before: beforeCounts, after: afterCounts },
      fingerprints: {
        outOfScopeCatalog: { before: beforeState.catalogIsolationDigest, after: afterState.catalogIsolationDigest },
        community: { before: beforeState.communityIsolationDigest, after: afterState.communityIsolationDigest },
      },
      protectedRecords: {
        portsmouthId: protectedAfter.portsmouth.id,
        hmsVictoryId: protectedAfter.victory.id,
        hmsVictorySiteId: protectedAfter.victory.siteId,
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
