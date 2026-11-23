import { infrastructureFixtureBatch } from "./catalog-insertion-fixture";
import { planCatalogInsertion, type CatalogState } from "./catalog-insertion";

const emptyState: CatalogState = {
  sites: [],
  ships: [],
  catalogIsolationDigest: "local-catalog-fixture",
  communityIsolationDigest: "local-community-fixture",
};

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
