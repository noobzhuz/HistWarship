import "../scripts/require-development";
import { PrismaClient } from "@prisma/client";

import { batch5CatalogInsertion } from "./catalog-insertion-batch-5";
import { batch6CatalogInsertion } from "./catalog-insertion-batch-6";
import { batch7CatalogInsertion } from "./catalog-insertion-batch-7";
import { batch8CatalogInsertion } from "./catalog-insertion-batch-8";
import { batch9CatalogInsertion } from "./catalog-insertion-batch-9";
import {
  assertDatabaseProjectIdentity,
  executeCatalogInsertion,
  planCatalogInsertion,
  type CatalogInsertionBatch,
} from "./catalog-insertion";
import { createPrismaCatalogInsertionAdapter } from "./prisma-catalog-insertion-adapter";

type Counts = { sites: number; ships: number; profiles: number; posts: number; comments: number; tags: number; proposals: number };
type PreparedExecution = { batch: CatalogInsertionBatch; before: Counts; after: Counts };

const community = { profiles: 3, posts: 18, comments: 20, tags: 6, proposals: 0 } as const;
const executions = new Map<string, PreparedExecution>([
  [batch5CatalogInsertion.key, { batch: batch5CatalogInsertion, before: { sites: 53, ships: 71, ...community }, after: { sites: 66, ships: 84, ...community } }],
  [batch6CatalogInsertion.key, { batch: batch6CatalogInsertion, before: { sites: 66, ships: 84, ...community }, after: { sites: 77, ships: 99, ...community } }],
  [batch7CatalogInsertion.key, { batch: batch7CatalogInsertion, before: { sites: 77, ships: 99, ...community }, after: { sites: 84, ships: 111, ...community } }],
  [batch8CatalogInsertion.key, { batch: batch8CatalogInsertion, before: { sites: 84, ships: 111, ...community }, after: { sites: 90, ships: 121, ...community } }],
  [batch9CatalogInsertion.key, { batch: batch9CatalogInsertion, before: { sites: 90, ships: 121, ...community }, after: { sites: 99, ships: 132, ...community } }],
]);

const readCounts = async (prisma: PrismaClient): Promise<Counts> => {
  const [sites, ships, profiles, posts, comments, tags, proposals] = await Promise.all([
    prisma.museumSite.count(), prisma.ship.count(), prisma.userProfile.count(), prisma.post.count(),
    prisma.comment.count(), prisma.postTag.count(), prisma.editProposal.count(),
  ]);
  return { sites, ships, profiles, posts, comments, tags, proposals };
};

const assertCounts = (actual: Counts, expected: Counts, label: string) => {
  for (const key of Object.keys(expected) as Array<keyof Counts>) {
    if (actual[key] !== expected[key]) throw new Error(`${label} ${key}: expected ${expected[key]}, received ${actual[key]}.`);
  }
};

const main = async () => {
  const key = process.argv.find((argument) => argument.startsWith("--batch="))?.split("=")[1];
  const execution = key ? executions.get(key) : undefined;
  if (!execution) throw new Error("A prepared completion batch key is required.");
  const databaseUrl = process.env.DATABASE_URL;
  const directUrl = process.env.DIRECT_URL;
  if (!databaseUrl || !directUrl) throw new Error("Controlled completion insertion requires DATABASE_URL and DIRECT_URL.");
  assertDatabaseProjectIdentity([databaseUrl, directUrl], execution.batch.expectedProjectRef);

  const prisma = new PrismaClient();
  try {
    const adapter = createPrismaCatalogInsertionAdapter(prisma, execution.batch);
    const [beforeState, beforeCounts] = await Promise.all([adapter.readState(), readCounts(prisma)]);
    assertCounts(beforeCounts, execution.before, "Pre-insertion");
    const dryRun = planCatalogInsertion(execution.batch, beforeState);
    const expectedWrites = execution.batch.sites.length + execution.batch.ships.length;
    if (dryRun.writeCount !== expectedWrites || dryRun.skippedSiteSlugs.length || dryRun.skippedShipSlugs.length) {
      throw new Error(`Pre-insertion plan for ${execution.batch.key} does not match its approved manifest.`);
    }

    const result = await executeCatalogInsertion(adapter, execution.batch, { databaseUrls: [databaseUrl, directUrl] });
    const [afterState, afterCounts] = await Promise.all([adapter.readState(), readCounts(prisma)]);
    assertCounts(afterCounts, execution.after, "Post-insertion");
    if (afterState.catalogIsolationDigest !== beforeState.catalogIsolationDigest) throw new Error("Out-of-scope catalog fingerprint changed.");
    if (afterState.communityIsolationDigest !== beforeState.communityIsolationDigest) throw new Error("Community fingerprint changed.");
    if (result.repeatPlan.writeCount !== 0) throw new Error("Post-insertion idempotency plan is not zero-write.");

    console.log(JSON.stringify({
      mode: "controlled-completion-insertion",
      projectRef: execution.batch.expectedProjectRef,
      batch: execution.batch.key,
      snapshotPath: result.snapshotPath,
      firstRun: { siteInserts: result.plan.siteInserts.length, shipInserts: result.plan.shipInserts.length, updates: 0, deletes: 0 },
      secondPlan: { inserts: result.repeatPlan.writeCount, updates: 0, deletes: 0 },
      counts: { before: beforeCounts, after: afterCounts },
    }, null, 2));
  } finally {
    await prisma.$disconnect();
  }
};

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
