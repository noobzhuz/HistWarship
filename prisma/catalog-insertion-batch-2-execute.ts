import "../scripts/require-development";
import { PrismaClient } from "@prisma/client";

import { batch2CatalogInsertion } from "./catalog-insertion-batch-2";
import {
  assertDatabaseProjectIdentity,
  executeCatalogInsertion,
  getCanonicalDigest,
  planCatalogInsertion,
} from "./catalog-insertion";
import { createPrismaCatalogInsertionAdapter } from "./prisma-catalog-insertion-adapter";

const EXPECTED_BEFORE = {
  sites: 11,
  ships: 20,
  profiles: 3,
  posts: 18,
  comments: 20,
  tags: 6,
  proposals: 0,
} as const;

const EXPECTED_AFTER = {
  ...EXPECTED_BEFORE,
  sites: 22,
  ships: 35,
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
  const [maritiman, smaland] = await Promise.all([
    prisma.museumSite.findUnique({ where: { slug: "maritiman" } }),
    prisma.ship.findUnique({ where: { slug: "hswms-smaland" } }),
  ]);
  if (!maritiman || !smaland) throw new Error("Maritiman or HSwMS Småland is missing.");
  if (smaland.siteId !== maritiman.id) throw new Error("HSwMS Småland is not associated with Maritiman.");
  return { maritiman, smaland };
};

const main = async () => {
  const databaseUrl = process.env.DATABASE_URL;
  const directUrl = process.env.DIRECT_URL;
  if (!databaseUrl || !directUrl) throw new Error("Batch 2 execution requires both DATABASE_URL and DIRECT_URL.");
  assertDatabaseProjectIdentity([databaseUrl, directUrl], batch2CatalogInsertion.expectedProjectRef);

  const prisma = new PrismaClient();
  try {
    const adapter = createPrismaCatalogInsertionAdapter(prisma, batch2CatalogInsertion);
    const [beforeState, beforeCounts, protectedBefore] = await Promise.all([
      adapter.readState(),
      readCounts(prisma),
      readProtectedRecords(prisma),
    ]);
    assertCounts(beforeCounts, EXPECTED_BEFORE, "Pre-insertion");

    const dryRun = planCatalogInsertion(batch2CatalogInsertion, beforeState);
    assertEqual(dryRun.siteInserts.length, 11, "Dry-run MuseumSite inserts");
    assertEqual(dryRun.shipInserts.length, 15, "Dry-run Ship inserts");
    assertEqual(dryRun.writeCount, 26, "Dry-run total inserts");
    assertEqual(dryRun.skippedSiteSlugs.length, 0, "Dry-run skipped MuseumSites");
    assertEqual(dryRun.skippedShipSlugs.length, 0, "Dry-run skipped Ships");

    const result = await executeCatalogInsertion(adapter, batch2CatalogInsertion, {
      databaseUrls: [databaseUrl, directUrl],
    });
    assertEqual(result.plan.siteInserts.length, 11, "Transaction MuseumSite inserts");
    assertEqual(result.plan.shipInserts.length, 15, "Transaction Ship inserts");
    assertEqual(result.plan.writeCount, 26, "Transaction total inserts");
    assertEqual(result.repeatPlan.writeCount, 0, "Second-run planned writes");

    const [afterState, afterCounts, protectedAfter, insertedSites, insertedShips] = await Promise.all([
      adapter.readState(),
      readCounts(prisma),
      readProtectedRecords(prisma),
      prisma.museumSite.findMany({
        where: { slug: { in: batch2CatalogInsertion.sites.map((site) => site.slug) } },
        select: { id: true, slug: true },
        orderBy: { slug: "asc" },
      }),
      prisma.ship.findMany({
        where: { slug: { in: batch2CatalogInsertion.ships.map((ship) => ship.slug) } },
        select: { id: true, slug: true, site: { select: { slug: true } } },
        orderBy: { slug: "asc" },
      }),
    ]);

    assertCounts(afterCounts, EXPECTED_AFTER, "Post-insertion");
    assertEqual(afterState.catalogIsolationDigest, beforeState.catalogIsolationDigest, "Out-of-scope catalog fingerprint");
    assertEqual(afterState.communityIsolationDigest, beforeState.communityIsolationDigest, "Community fingerprint");
    assertEqual(getCanonicalDigest(protectedAfter.maritiman), getCanonicalDigest(protectedBefore.maritiman), "Maritiman record");
    assertEqual(getCanonicalDigest(protectedAfter.smaland), getCanonicalDigest(protectedBefore.smaland), "HSwMS Småland record");
    assertEqual(insertedSites.length, 11, "Inserted MuseumSite readback count");
    assertEqual(insertedShips.length, 15, "Inserted Ship readback count");

    for (const site of batch2CatalogInsertion.sites) {
      const persisted = insertedSites.find((candidate) => candidate.slug === site.slug);
      if (!persisted || persisted.id !== site.id) throw new Error(`MuseumSite readback mismatch: ${site.slug}.`);
    }
    for (const ship of batch2CatalogInsertion.ships) {
      const persisted = insertedShips.find((candidate) => candidate.slug === ship.slug);
      if (!persisted || persisted.id !== ship.id || persisted.site.slug !== ship.siteSlug) {
        throw new Error(`Ship readback mismatch: ${ship.slug}.`);
      }
    }

    console.log(JSON.stringify({
      mode: "controlled-batch-2-insertion",
      projectRef: batch2CatalogInsertion.expectedProjectRef,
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
        maritimanId: protectedAfter.maritiman.id,
        hswmsSmalandId: protectedAfter.smaland.id,
        hswmsSmalandSiteId: protectedAfter.smaland.siteId,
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
