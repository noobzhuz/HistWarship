import catalogHeroImages from "../content/catalog-hero-images.json";

import type { CatalogInsertionBatch } from "./catalog-insertion";

type CatalogHeroEntity = "ship" | "museumSite";

const imagePaths = catalogHeroImages as {
  ships: Record<string, string>;
  sites: Record<string, string>;
};

export const getCatalogHeroImagePath = (entityType: CatalogHeroEntity, slug: string) => {
  const path = entityType === "ship" ? imagePaths.ships[slug] : imagePaths.sites[slug];
  return path ?? (entityType === "ship" ? "/placeholder-ship.svg" : "/placeholder-site.svg");
};

export const applyCatalogHeroImages = (batch: CatalogInsertionBatch): CatalogInsertionBatch => ({
  ...batch,
  sites: batch.sites.map((site) => ({
    ...site,
    heroImageUrl: getCatalogHeroImagePath("museumSite", site.slug),
  })),
  ships: batch.ships.map((ship) => ({
    ...ship,
    heroImageUrl: getCatalogHeroImagePath("ship", ship.slug),
  })),
});
