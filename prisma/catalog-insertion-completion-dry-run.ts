import { Prisma } from "@prisma/client";

import { batch5CatalogInsertion } from "./catalog-insertion-batch-5";
import { batch6CatalogInsertion } from "./catalog-insertion-batch-6";
import { batch7CatalogInsertion } from "./catalog-insertion-batch-7";
import { batch8CatalogInsertion } from "./catalog-insertion-batch-8";
import { batch9CatalogInsertion } from "./catalog-insertion-batch-9";
import {
  getCanonicalDigest,
  getCanonicalSiteDigest,
  planCatalogInsertion,
  type CatalogState,
} from "./catalog-insertion";

const batches = [batch5CatalogInsertion, batch6CatalogInsertion, batch7CatalogInsertion, batch8CatalogInsertion, batch9CatalogInsertion];
const state: CatalogState = {
  sites: ["dutch-navy-museum", "naval-museum-gdynia", "espaco-cultural-da-marinha"].map((slug) => ({
    id: `protected-${slug}`,
    slug,
    name: slug,
    canonicalDigest: "protected-existing-site",
  })),
  ships: [],
  catalogIsolationDigest: "local-protected-catalog",
  communityIsolationDigest: "local-protected-community",
};

const results = batches.map((batch) => {
  const firstPlan = planCatalogInsertion(batch, state);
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
  if (repeatPlan.writeCount !== 0) throw new Error(`${batch.key} failed local readback/idempotency simulation.`);
  return {
    batch: batch.key,
    siteInserts: firstPlan.siteInserts.length,
    shipInserts: firstPlan.shipInserts.length,
    inserts: firstPlan.writeCount,
    updates: 0,
    deletes: 0,
    repeatWrites: repeatPlan.writeCount,
  };
});

console.log(JSON.stringify({
  mode: "completion-sprint-local-dry-run",
  remoteDatabaseAccessed: false,
  databaseWritesExecuted: 0,
  batches: results,
  totals: {
    museumSiteInserts: results.reduce((sum, result) => sum + result.siteInserts, 0),
    shipInserts: results.reduce((sum, result) => sum + result.shipInserts, 0),
    inserts: results.reduce((sum, result) => sum + result.inserts, 0),
    updates: 0,
    deletes: 0,
  },
}, null, 2));
