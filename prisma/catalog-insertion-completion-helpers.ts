import { OpenStatus, ShipType } from "@prisma/client";

import {
  getCatalogShipId,
  getCatalogSiteId,
  type BasicCatalogShip,
  type BasicCatalogSite,
} from "./catalog-insertion";
import { getCatalogHeroImagePath } from "./catalog-hero-images";

export const COMPLETION_RESEARCHED_AT = new Date("2026-11-24T12:00:00.000Z");

type SiteInput = Omit<BasicCatalogSite, "id" | "heroImageUrl" | "statusUpdatedAt">;
type ShipInput = Omit<BasicCatalogShip, "id" | "heroImageUrl" | "statusUpdatedAt">;

export const completionSite = (site: SiteInput): BasicCatalogSite => ({
  ...site,
  id: getCatalogSiteId(site.slug),
  statusUpdatedAt: site.openStatus === OpenStatus.UNKNOWN ? undefined : COMPLETION_RESEARCHED_AT,
  heroImageUrl: getCatalogHeroImagePath("museumSite", site.slug),
});

export const completionShip = (ship: ShipInput): BasicCatalogShip => ({
  ...ship,
  id: getCatalogShipId(ship.slug),
  statusUpdatedAt: ship.openStatus === OpenStatus.UNKNOWN ? undefined : COMPLETION_RESEARCHED_AT,
  heroImageUrl: getCatalogHeroImagePath("ship", ship.slug),
});

export { OpenStatus, ShipType };
