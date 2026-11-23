import { PrismaClient } from "@prisma/client";

import { batch1CatalogInsertion } from "./catalog-insertion-batch-1";
import { infrastructureFixtureBatch } from "./catalog-insertion-fixture";
import {
  assertDatabaseProjectIdentity,
  planCatalogInsertion,
  type CatalogState,
} from "./catalog-insertion";
import { createPrismaCatalogInsertionAdapter } from "./prisma-catalog-insertion-adapter";

const emptyState: CatalogState = {
  sites: [],
  ships: [],
  catalogIsolationDigest: "local-catalog-fixture",
  communityIsolationDigest: "local-community-fixture",
};

const runLocalFixture = () => {
  const plan = planCatalogInsertion(infrastructureFixtureBatch, emptyState);

  console.log(JSON.stringify({
    mode: "local-dry-run",
    batch: infrastructureFixtureBatch.key,
    siteInserts: plan.siteInserts.map((site) => site.slug),
    shipInserts: plan.shipInserts.map((ship) => ship.slug),
    reusedSites: plan.reusedSiteSlugs,
    writes: plan.writeCount,
    remoteDatabaseAccessed: false,
  }, null, 2));
};

const runBatch1ReadOnlyPreflight = async () => {
  const databaseUrl = process.env.DATABASE_URL;
  const directUrl = process.env.DIRECT_URL;
  if (!databaseUrl || !directUrl) {
    throw new Error("Batch 1 preflight requires both DATABASE_URL and DIRECT_URL.");
  }
  assertDatabaseProjectIdentity([databaseUrl, directUrl], batch1CatalogInsertion.expectedProjectRef);

  const prisma = new PrismaClient();
  try {
    const adapter = createPrismaCatalogInsertionAdapter(prisma, batch1CatalogInsertion);
    const [state, profileCount, postCount, commentCount, tagCount, proposalCount] = await Promise.all([
      adapter.readState(),
      prisma.userProfile.count(),
      prisma.post.count(),
      prisma.comment.count(),
      prisma.postTag.count(),
      prisma.editProposal.count(),
    ]);
    const plan = planCatalogInsertion(batch1CatalogInsertion, state);
    const snapshotPath = await adapter.writePrivateSnapshot(state);
    const reusedSites = plan.reusedSiteSlugs.map((slug) => {
      const site = state.sites.find((candidate) => candidate.slug === slug);
      if (!site) throw new Error(`Read-only preflight could not resolve reused MuseumSite ${slug}.`);
      return { id: site.id, slug: site.slug, name: site.name };
    });

    console.log(JSON.stringify({
      mode: "remote-read-only-preflight",
      projectRef: batch1CatalogInsertion.expectedProjectRef,
      batch: batch1CatalogInsertion.key,
      existingCatalog: {
        sites: state.sites.length,
        ships: state.ships.length,
      },
      communityCounts: {
        profiles: profileCount,
        posts: postCount,
        comments: commentCount,
        tags: tagCount,
        proposals: proposalCount,
      },
      fingerprints: {
        outOfScopeCatalog: state.catalogIsolationDigest,
        community: state.communityIsolationDigest,
      },
      snapshotPath,
      reusedSites,
      siteInserts: plan.siteInserts.map((site) => ({ id: site.id, slug: site.slug })),
      shipInserts: plan.shipInserts.map((ship) => ({ id: ship.id, slug: ship.slug, siteSlug: ship.siteSlug })),
      plannedWrites: plan.writeCount,
      plannedUpdates: 0,
      plannedDeletes: 0,
      databaseWritesExecuted: 0,
    }, null, 2));
  } finally {
    await prisma.$disconnect();
  }
};

const main = async () => {
  const batchArgument = process.argv.find((argument) => argument.startsWith("--batch="))?.split("=")[1];

  if (batchArgument === batch1CatalogInsertion.key) {
    await runBatch1ReadOnlyPreflight();
  } else if (batchArgument) {
    throw new Error(`Unknown catalog dry-run batch: ${batchArgument}`);
  } else {
    runLocalFixture();
  }
};

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
