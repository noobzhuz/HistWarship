import { OpenStatus, ShipType } from "@prisma/client";

import {
  getCatalogShipId,
  getCatalogSiteId,
  type CatalogInsertionBatch,
} from "./catalog-insertion";

export const infrastructureFixtureBatch: CatalogInsertionBatch = {
  key: "phase-2a-infrastructure-fixture",
  expectedProjectRef: "local-fixture",
  reusedSiteSlugs: [],
  sites: [
    {
      id: getCatalogSiteId("phase-2a-fixture-harbor"),
      slug: "phase-2a-fixture-harbor",
      name: "Phase 2A Fixture Harbor",
      summary: "A local-only fixture used to validate shared-site Basic catalog insertion.",
      city: "Fixture City",
      country: "Test Country",
      latitude: "10.000000",
      longitude: "20.000000",
      officialWebsite: "https://example.com/fixture-harbor",
      sourceNotes: "Synthetic local test fixture; never publish.",
      openStatus: OpenStatus.UNKNOWN,
      heroImageUrl: "/placeholder-site.svg",
    },
  ],
  ships: [
    {
      id: getCatalogShipId("phase-2a-fixture-destroyer"),
      slug: "phase-2a-fixture-destroyer",
      name: "Phase 2A Fixture Destroyer",
      summary: "A synthetic Basic Ship without optional class or date facts.",
      type: ShipType.DESTROYER,
      typeLabel: "Destroyer",
      country: "Test Country",
      siteSlug: "phase-2a-fixture-harbor",
      officialWebsite: "https://example.com/fixture-destroyer",
      sourceNotes: "Synthetic local test fixture; never publish.",
      openStatus: OpenStatus.UNKNOWN,
      heroImageUrl: "/placeholder-ship.svg",
    },
    {
      id: getCatalogShipId("phase-2a-fixture-submarine"),
      slug: "phase-2a-fixture-submarine",
      name: "Phase 2A Fixture Submarine",
      summary: "A second synthetic Ship proving that one MuseumSite can serve multiple vessels.",
      type: ShipType.SUBMARINE,
      typeLabel: "Submarine",
      country: "Test Country",
      siteSlug: "phase-2a-fixture-harbor",
      officialWebsite: "https://example.com/fixture-submarine",
      sourceNotes: "Synthetic local test fixture; never publish.",
      openStatus: OpenStatus.UNKNOWN,
      heroImageUrl: "/placeholder-ship.svg",
    },
  ],
};

export const existingSiteFixtureBatch: CatalogInsertionBatch = {
  key: "phase-2a-existing-site-fixture",
  expectedProjectRef: "local-fixture",
  reusedSiteSlugs: ["phase-2a-existing-fixture-site"],
  sites: [],
  ships: [
    {
      id: getCatalogShipId("phase-2a-reused-site-ship"),
      slug: "phase-2a-reused-site-ship",
      name: "Phase 2A Reused-site Ship",
      summary: "A synthetic Basic Ship used to validate existing MuseumSite reuse.",
      type: ShipType.OTHER,
      typeLabel: "Monitor",
      country: "Test Country",
      siteSlug: "phase-2a-existing-fixture-site",
      officialWebsite: "https://example.com/reused-site-ship",
      sourceNotes: "Synthetic local test fixture; never publish.",
      openStatus: OpenStatus.UNKNOWN,
      heroImageUrl: "/placeholder-ship.svg",
    },
  ],
};
