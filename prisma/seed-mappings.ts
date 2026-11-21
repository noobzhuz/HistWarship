import type { SeedMuseumSite, SeedShip } from "./seed-data";

export const getSiteEnrichmentData = (site: SeedMuseumSite) => ({
  description: site.description,
  address: site.address,
  visitorInfo: site.visitorInfo,
  accessibilityNotes: site.accessibilityNotes,
  visitDurationMinutes: site.visitDurationMinutes,
  officialWebsite: site.officialWebsite,
  wikipediaUrl: site.wikipediaUrl,
  sourceNotes: site.sourceNotes,
  openStatus: site.openStatus,
  statusNote: site.statusNote,
  statusUpdatedAt: site.statusUpdatedAt,
  statusSourceUrl: site.statusSourceUrl,
  expectedReopenText: site.expectedReopenText,
  expectedReopenDate: site.expectedReopenDate,
});

export const getShipEnrichmentData = (ship: SeedShip) => ({
  hullNumber: ship.hullNumber,
  commissionedYear: ship.commissionedYear,
  decommissionedYear: ship.decommissionedYear,
  preservationStatus: ship.preservationStatus,
  openStatus: ship.openStatus,
  statusNote: ship.statusNote,
  statusUpdatedAt: ship.statusUpdatedAt,
  statusSourceUrl: ship.statusSourceUrl,
  expectedReopenText: ship.expectedReopenText,
  expectedReopenDate: ship.expectedReopenDate,
  overview: ship.overview,
  whyVisit: ship.whyVisit,
  history: ship.history,
  technicalInfo: ship.technicalInfo,
  visitorNotes: ship.visitorNotes,
  officialWebsite: ship.officialWebsite,
  wikipediaUrl: ship.wikipediaUrl,
  sourceNotes: ship.sourceNotes,
});

export const getSiteCatalogUpdateData = (site: SeedMuseumSite) => ({
  summary: site.summary,
  ...getSiteEnrichmentData(site),
});

export const getShipCatalogUpdateData = (ship: SeedShip) => ({
  summary: ship.summary,
  ...getShipEnrichmentData(ship),
});
