import { PrismaClient } from "@prisma/client";
import { loadDevelopmentEnv } from "../scripts/development-env";

import { batch1CatalogInsertion } from "./catalog-insertion-batch-1";
import { batch2CatalogInsertion } from "./catalog-insertion-batch-2";
import { batch3CatalogInsertion } from "./catalog-insertion-batch-3";
import { batch4CatalogInsertion } from "./catalog-insertion-batch-4";
import { batch5CatalogInsertion } from "./catalog-insertion-batch-5";
import { batch6CatalogInsertion } from "./catalog-insertion-batch-6";
import { batch7CatalogInsertion } from "./catalog-insertion-batch-7";
import { batch8CatalogInsertion } from "./catalog-insertion-batch-8";
import { batch9CatalogInsertion } from "./catalog-insertion-batch-9";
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

const remoteBatches = new Map([
  [batch1CatalogInsertion.key, batch1CatalogInsertion],
  [batch2CatalogInsertion.key, batch2CatalogInsertion],
  [batch3CatalogInsertion.key, batch3CatalogInsertion],
  [batch4CatalogInsertion.key, batch4CatalogInsertion],
  [batch5CatalogInsertion.key, batch5CatalogInsertion],
  [batch6CatalogInsertion.key, batch6CatalogInsertion],
  [batch7CatalogInsertion.key, batch7CatalogInsertion],
  [batch8CatalogInsertion.key, batch8CatalogInsertion],
  [batch9CatalogInsertion.key, batch9CatalogInsertion],
]);

const completionExpectedStates = new Map<string, Array<[number, number]>>([
  [batch5CatalogInsertion.key, [[53, 71], [66, 84]]],
  [batch6CatalogInsertion.key, [[53, 71], [66, 84], [77, 99]]],
  [batch7CatalogInsertion.key, [[53, 71], [77, 99], [84, 111]]],
  [batch8CatalogInsertion.key, [[53, 71], [84, 111], [90, 121]]],
  [batch9CatalogInsertion.key, [[53, 71], [90, 121], [99, 132]]],
]);

const runReadOnlyPreflight = async (batch: typeof batch1CatalogInsertion) => {
  loadDevelopmentEnv();
  const databaseUrl = process.env.DATABASE_URL;
  const directUrl = process.env.DIRECT_URL;
  if (!databaseUrl || !directUrl) {
    throw new Error("Remote catalog preflight requires both DATABASE_URL and DIRECT_URL.");
  }
  assertDatabaseProjectIdentity([databaseUrl, directUrl], batch.expectedProjectRef);

  const prisma = new PrismaClient();
  try {
    const adapter = createPrismaCatalogInsertionAdapter(prisma, batch);
    const [state, profileCount, postCount, commentCount, tagCount, proposalCount] = await Promise.all([
      adapter.readState(),
      prisma.userProfile.count(),
      prisma.post.count(),
      prisma.comment.count(),
      prisma.postTag.count(),
      prisma.editProposal.count(),
    ]);
    const isBatch2ExpectedState = (state.sites.length === 11 && state.ships.length === 20)
      || (state.sites.length === 22 && state.ships.length === 35);
    if (batch.key === batch2CatalogInsertion.key && !isBatch2ExpectedState) {
      throw new Error(`Batch 2 preflight expected the 11/20 baseline or 22/35 completed catalog, received ${state.sites.length}/${state.ships.length}.`);
    }
    const isBatch3ExpectedState = (state.sites.length === 22 && state.ships.length === 35)
      || (state.sites.length === 37 && state.ships.length === 52);
    if (batch.key === batch3CatalogInsertion.key && !isBatch3ExpectedState) {
      throw new Error(`Batch 3 preflight expected the 22/35 baseline or 37/52 completed catalog, received ${state.sites.length}/${state.ships.length}.`);
    }
    const isBatch4ExpectedState = (state.sites.length === 37 && state.ships.length === 52)
      || (state.sites.length === 53 && state.ships.length === 71);
    if (batch.key === batch4CatalogInsertion.key && !isBatch4ExpectedState) {
      throw new Error(`Batch 4 preflight expected the 37/52 baseline or 53/71 completed catalog, received ${state.sites.length}/${state.ships.length}.`);
    }
    const expectedCompletionStates = completionExpectedStates.get(batch.key);
    if (expectedCompletionStates && !expectedCompletionStates.some(([sites, ships]) => sites === state.sites.length && ships === state.ships.length)) {
      throw new Error(`${batch.key} preflight received unexpected catalog baseline ${state.sites.length}/${state.ships.length}.`);
    }
    const plan = planCatalogInsertion(batch, state);
    const snapshotPath = await adapter.writePrivateSnapshot(state);
    const reusedSites = plan.reusedSiteSlugs.map((slug) => {
      const site = state.sites.find((candidate) => candidate.slug === slug);
      if (!site) throw new Error(`Read-only preflight could not resolve reused MuseumSite ${slug}.`);
      return { id: site.id, slug: site.slug, name: site.name };
    });

    console.log(JSON.stringify({
      mode: "remote-read-only-preflight",
      projectRef: batch.expectedProjectRef,
      batch: batch.key,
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

  const remoteBatch = batchArgument ? remoteBatches.get(batchArgument) : undefined;
  if (remoteBatch) {
    await runReadOnlyPreflight(remoteBatch);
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
