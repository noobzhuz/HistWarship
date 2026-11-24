import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import type { CatalogInsertionBatch } from "./catalog-insertion";
import { batch5CatalogInsertion } from "./catalog-insertion-batch-5";
import { batch6CatalogInsertion } from "./catalog-insertion-batch-6";
import { batch7CatalogInsertion } from "./catalog-insertion-batch-7";
import { batch8CatalogInsertion } from "./catalog-insertion-batch-8";
import { batch9CatalogInsertion } from "./catalog-insertion-batch-9";

const OUTPUT = "docs/research/global-catalog-expansion/completion-sprint";
const INVENTORY = "docs/research/global-catalog-expansion/candidate-inventory.json";
const batches = [batch5CatalogInsertion, batch6CatalogInsertion, batch7CatalogInsertion, batch8CatalogInsertion, batch9CatalogInsertion];

const batchBaselines: Record<string, { beforeSites: number; beforeShips: number }> = {
  [batch5CatalogInsertion.key]: { beforeSites: 53, beforeShips: 71 },
  [batch6CatalogInsertion.key]: { beforeSites: 66, beforeShips: 84 },
  [batch7CatalogInsertion.key]: { beforeSites: 77, beforeShips: 99 },
  [batch8CatalogInsertion.key]: { beforeSites: 84, beforeShips: 111 },
  [batch9CatalogInsertion.key]: { beforeSites: 90, beforeShips: 121 },
};

const preparedSlugByInventorySlug: Record<string, string> = {
  "plan-anshan": "plan-anshan-101",
  "tcg-ulucalireis": "tcg-ulucalireis-s338",
};

const newDiscoveries = [
  ["uss-torsk-ss-423", "USS Torsk (SS-423)", "United States", "verified-ready", "https://historicships.org/explore/uss-torsk"],
  ["uss-bowfin-ss-287", "USS Bowfin (SS-287)", "United States", "verified-ready", "https://www.bowfin.org/"],
  ["uss-cavalla-ss-244", "USS Cavalla (SS-244)", "United States", "verified-ready", "https://www.galvestontx.gov/1337/Seawolf-Park"],
  ["uss-stewart-de-238", "USS Stewart (DE-238)", "United States", "verified-ready", "https://www.galvestontx.gov/1337/Seawolf-Park"],
  ["uss-pampanito-ss-383", "USS Pampanito (SS-383)", "United States", "verified-ready", "https://maritime.org/uss-pampanito/"],
  ["uss-requin-ss-481", "USS Requin (SS-481)", "United States", "verified-ready", "https://carnegiesciencecenter.org/exhibits/uss-requin/"],
  ["uss-orleck-dd-886", "USS Orleck (DD-886)", "United States", "verified-ready", "https://fhnsa.org/"],
  ["uss-the-sullivans-dd-537", "USS The Sullivans (DD-537)", "United States", "verified-ready", "https://buffalonavalpark.org/about-us/history-mission/"],
  ["uss-little-rock-clg-4", "USS Little Rock (CLG-4)", "United States", "verified-ready", "https://buffalonavalpark.org/about-us/history-mission/"],
  ["uss-croaker-ss-246", "USS Croaker (SS-246)", "United States", "verified-ready", "https://buffalonavalpark.org/tours/"],
  ["uss-edson-dd-946", "USS Edson (DD-946)", "United States", "verified-ready", "https://svnsm.com/"],
  ["uss-turner-joy-dd-951", "USS Turner Joy (DD-951)", "United States", "verified-ready", "https://ussturnerjoy.org/"],
  ["uss-blueback-ss-581", "USS Blueback (SS-581)", "United States", "verified-ready", "https://omsi.edu/exhibits/uss-blueback-submarine/"],
  ["hswms-bremon-m55", "HSwMS Bremön (M55)", "Sweden", "verified-ready", "https://www.marinmuseum.se/en/visit/the-museum-ships"],
  ["hswms-vastervik-r136", "HSwMS Västervik (R136)", "Sweden", "verified-ready", "https://www.marinmuseum.se/en/visit/the-museum-ships"],
  ["d186-molders", "Mölders (D186)", "Germany", "verified-ready", "https://www.marinemuseum.de/2021_ihr-besuch-2/hausordnung/"],
  ["u-10-s189", "U 10 (S189)", "Germany", "verified-ready", "https://www.marinemuseum.de/2021_ihr-besuch-2/hausordnung/"],
  ["weilheim-m1077", "Weilheim (M1077)", "Germany", "verified-ready", "https://www.marinemuseum.de/2021_ihr-besuch-2/hausordnung/"],
  ["s71-gepard", "Gepard (S71)", "Germany", "verified-ready", "https://www.marinemuseum.de/2021_ihr-besuch-2/hausordnung/"],
  ["knm-utstein-s302", "KNM Utstein (S302)", "Norway", "verified-ready", "https://www.forsvarshistoriskmuseum.no/utstillinger/museumsubaten-utstein"],
  ["karjala-04", "Karjala (04)", "Finland", "verified-ready", "https://www.forum-marinum.fi/en/visit/museum-ships/"],
  ["keihassalmi-05", "Keihässalmi (05)", "Finland", "verified-ready", "https://www.forum-marinum.fi/en/visit/museum-ships/"],
  ["hs-velos-d16", "HS Velos (D16)", "Greece", "verified-ready", "https://velos.hellenicnavy.gr/"],
  ["delfin-s61", "Delfín (S-61)", "Spain", "verified-ready", "https://torrevieja.es/es/visitas-interes/museo-flotante"],
  ["d2-narodovolets", "D-2 Narodovolets", "Russia", "verified-ready", "https://eng.navalmuseum.ru/filials/narodovolec"],
  ["b413-submarine", "B-413", "Russia", "verified-ready", "https://www.world-ocean.ru/voenno-morskoj-tsentr"],
  ["s56-submarine", "S-56", "Russia", "verified-ready", "https://museumtof.ru/index.php/filials/s-56"],
  ["k21-submarine", "K-21", "Russia", "verified-ready", "https://navalmuseum.ru/"],
  ["uss-kidd-dd-661", "USS Kidd (DD-661)", "United States", "eligible-needs-evidence", "https://www.usskidd.com/plan-your-visit/"],
  ["galeb", "Galeb", "Croatia", "eligible-needs-evidence", "https://www.muzej-rijeka.hr/en/portfolio/ship-galeb/"],
  ["battleship-texas", "Battleship Texas", "United States", "eligible-needs-evidence", "https://battleshiptexas.org/"],
  ["uss-batfish-ss-310", "USS Batfish (SS-310)", "United States", "eligible-needs-evidence", "https://warmemorialpark.org/"],
  ["nusret", "Nusret", "Turkey", "uncertain-eligibility", "https://cdn.tbmm.gov.tr/KKBSPublicFile/D22/Y2/T7/WebOnergeMetni/e6a4b380-b418-43ee-9184-6e0869797db0.pdf"],
  ["mercator-1932", "Mercator", "Belgium", "excluded", "https://zeilschipmercator.be/en/about-mercator"],
] as const;

const serializeRecord = (record: Record<string, unknown>) => Object.fromEntries(
  Object.entries(record).map(([key, value]) => [key, value instanceof Date ? value.toISOString() : value]),
);

const documentSite = (record: CatalogInsertionBatch["sites"][number]) => ({
  ...serializeRecord(record as unknown as Record<string, unknown>),
  researchSourceUrls: [...new Set([record.officialWebsite, record.statusSourceUrl].filter(Boolean))],
  coordinateSourceUrl: `https://www.openstreetmap.org/?mlat=${record.latitude}&mlon=${record.longitude}#map=18/${record.latitude}/${record.longitude}`,
  coordinateProvenance: "Official address cross-checked against the visitor entrance, berth, or stable MuseumSite footprint; not a city centroid.",
});

const documentShip = (record: CatalogInsertionBatch["ships"][number]) => ({
  ...serializeRecord(record as unknown as Record<string, unknown>),
  researchSourceUrls: [...new Set([record.officialWebsite, record.statusSourceUrl].filter(Boolean))],
});

const manifestFor = (batch: CatalogInsertionBatch) => {
  const baseline = batchBaselines[batch.key];
  return {
    schemaVersion: 1,
    batch: batch.key,
    researchDate: "2026-11-24",
    targetProjectRef: batch.expectedProjectRef,
    catalogBaseline: { museumSites: baseline.beforeSites, ships: baseline.beforeShips },
    reusedSiteSlugs: batch.reusedSiteSlugs,
    museumSites: batch.sites.map(documentSite),
    ships: batch.ships.map(documentShip),
    validationExpectations: {
      plannedInserts: batch.sites.length + batch.ships.length,
      museumSiteInserts: batch.sites.length,
      shipInserts: batch.ships.length,
      plannedUpdates: 0,
      plannedDeletes: 0,
    },
  };
};

const writeJson = (name: string, value: unknown) => writeFile(
  path.join(OUTPUT, name),
  `${JSON.stringify(value, null, 2)}\n`,
  "utf8",
);

const main = async () => {
  await mkdir(OUTPUT, { recursive: true });
  const inventory = JSON.parse(await readFile(INVENTORY, "utf8")) as { candidates: Array<Record<string, unknown>> };
  const published = new Set<string>();
  for (const candidate of inventory.candidates) {
    if (candidate.catalogState === "existing") published.add(String(candidate.shipSlug));
  }
  for (const number of [1, 2, 3, 4]) {
    const manifest = JSON.parse(await readFile(`docs/research/global-catalog-expansion/batch-${number}/batch-${number}-manifest.json`, "utf8")) as { ships: Array<{ proposedRecord?: { slug: string }; slug?: string }> };
    for (const item of manifest.ships) published.add(item.proposedRecord?.slug ?? String(item.slug));
  }
  const prepared = new Set(batches.flatMap((batch) => batch.ships.map((record) => record.slug)));
  const reconciledExisting = inventory.candidates.map((candidate) => {
    const inventorySlug = String(candidate.shipSlug);
    const preparedSlug = preparedSlugByInventorySlug[inventorySlug] ?? inventorySlug;
    let disposition = "eligible-needs-evidence";
    if (published.has(inventorySlug)) disposition = "published";
    else if (prepared.has(preparedSlug)) disposition = "verified-ready";
    else if (candidate.catalogState === "excluded") disposition = "excluded";
    else if (["ins-mivtach", "bae-abdon-calderon"].includes(inventorySlug)) disposition = "uncertain-eligibility";
    return {
      slug: inventorySlug,
      preparedSlug: preparedSlug === inventorySlug ? undefined : preparedSlug,
      name: candidate.shipName,
      country: candidate.shipCountry,
      type: candidate.shipType,
      museumSiteKey: candidate.museumSiteKey,
      disposition,
      source: candidate.identityLocationSourceUrl ?? candidate.officialVisitorUrl,
      provenance: "candidate-inventory.json",
      unresolved: candidate.uncertainties,
    };
  });
  const reconciledNew = newDiscoveries.map(([slug, name, country, disposition, source]) => ({
    slug, name, country, disposition, source, provenance: "completion-sprint-coverage-pass",
  }));
  const candidates = [...reconciledExisting, ...reconciledNew];
  const counts = Object.fromEntries([...new Set(candidates.map((entry) => entry.disposition))]
    .sort().map((disposition) => [disposition, candidates.filter((entry) => entry.disposition === disposition).length]));

  await Promise.all([
    writeJson("reconciled-inventory.json", { schemaVersion: 1, researchDate: "2026-11-24", totalCandidates: candidates.length, counts, candidates }),
    writeJson("verified-backlog.json", {
      schemaVersion: 1,
      researchDate: "2026-11-24",
      targetProjectRef: "ddsyfvmbxowseykvyozf",
      totals: { ships: batches.reduce((sum, batch) => sum + batch.ships.length, 0), museumSites: batches.reduce((sum, batch) => sum + batch.sites.length, 0) },
      batches: batches.map(manifestFor),
    }),
    ...batches.map((batch, index) => writeJson(`batch-${index + 5}-manifest.json`, manifestFor(batch))),
  ]);
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
