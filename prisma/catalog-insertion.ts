import { createHash } from "node:crypto";

import type { OpenStatus, ShipType } from "@prisma/client";

export type BasicCatalogSite = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  city: string;
  country: string;
  address?: string;
  latitude: string;
  longitude: string;
  officialWebsite: string;
  sourceNotes: string;
  openStatus: OpenStatus;
  statusUpdatedAt?: Date;
  statusSourceUrl?: string;
  heroImageUrl: string;
};

export type BasicCatalogShip = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  type: ShipType;
  typeLabel: string;
  country: string;
  siteSlug: string;
  officialWebsite: string;
  sourceNotes: string;
  openStatus: OpenStatus;
  statusUpdatedAt?: Date;
  statusSourceUrl?: string;
  heroImageUrl: string;
  alternateNames?: string[];
  hullNumber?: string;
  shipClass?: string;
  launchedYear?: number;
};

export type CatalogInsertionBatch = {
  key: string;
  expectedProjectRef: string;
  reusedSiteSlugs: string[];
  sites: BasicCatalogSite[];
  ships: BasicCatalogShip[];
};

export type CatalogRecordSnapshot = {
  id: string;
  slug: string;
  name: string;
  canonicalDigest: string;
  siteSlug?: string;
};

export type CatalogState = {
  sites: CatalogRecordSnapshot[];
  ships: CatalogRecordSnapshot[];
  catalogIsolationDigest: string;
  communityIsolationDigest: string;
};

export type CatalogInsertionPlan = {
  siteInserts: BasicCatalogSite[];
  shipInserts: BasicCatalogShip[];
  reusedSiteSlugs: string[];
  skippedSiteSlugs: string[];
  skippedShipSlugs: string[];
  writeCount: number;
};

export type ApprovedBatchScope = {
  expectedProjectRef: string;
  newSiteSlugs: readonly string[];
  reusedSiteSlugs: readonly string[];
  shipSlugs: readonly string[];
};

export const approvedCatalogInsertionScopes: Record<string, ApprovedBatchScope> = {
  "phase-2a-infrastructure-fixture": {
    expectedProjectRef: "local-fixture",
    newSiteSlugs: ["phase-2a-fixture-harbor"],
    reusedSiteSlugs: [],
    shipSlugs: ["phase-2a-fixture-destroyer", "phase-2a-fixture-submarine"],
  },
  "phase-2a-existing-site-fixture": {
    expectedProjectRef: "local-fixture",
    newSiteSlugs: [],
    reusedSiteSlugs: ["phase-2a-existing-fixture-site"],
    shipSlugs: ["phase-2a-reused-site-ship"],
  },
  "global-catalog-expansion-batch-1": {
    expectedProjectRef: "ddsyfvmbxowseykvyozf",
    newSiteSlugs: [
      "historic-dockyard-chatham",
      "charlestown-navy-yard",
      "jmsdf-kure-museum",
      "australian-national-maritime-museum",
    ],
    reusedSiteSlugs: ["portsmouth-historic-dockyard"],
    shipSlugs: [
      "hms-warrior-1860",
      "hms-m33",
      "mary-rose",
      "hms-cavalier",
      "hms-ocelot",
      "hms-gannet-1878",
      "uss-constitution",
      "uss-cassin-young",
      "js-akishio",
      "hmas-vampire",
      "hmas-onslow",
    ],
  },
  "global-catalog-expansion-batch-2": {
    expectedProjectRef: "ddsyfvmbxowseykvyozf",
    newSiteSlugs: [
      "uss-alabama-battleship-memorial-park",
      "patriots-point",
      "intrepid-museum",
      "cite-de-la-mer",
      "maille-breze-nantes",
      "laboe-naval-memorial",
      "vasa-museum",
      "hms-caroline-belfast",
      "royal-navy-submarine-museum",
      "ins-kursura-submarine-museum",
      "hellenic-maritime-heritage-park",
    ],
    reusedSiteSlugs: ["maritiman"],
    shipSlugs: [
      "uss-alabama",
      "uss-drum",
      "uss-yorktown-cv-10",
      "uss-laffey-dd-724",
      "uss-intrepid-cv-11",
      "uss-growler-ssg-577",
      "le-redoutable-s611",
      "maille-breze",
      "u-995",
      "vasa",
      "hswms-nordkaparen",
      "hms-caroline",
      "hms-alliance",
      "ins-kursura",
      "georgios-averof",
    ],
  },
  "global-catalog-expansion-batch-3": {
    expectedProjectRef: "ddsyfvmbxowseykvyozf",
    newSiteSlugs: [
      "navy-destroyer-museum-tainan",
      "seoul-battleship-park",
      "surabaya-submarine-monument",
      "queensland-maritime-museum",
      "wa-maritime-museum",
      "hmas-castlemaine-museum",
      "espaco-cultural-da-marinha",
      "presidente-sarmiento-museum-ship",
      "submarine-abtao-museum",
      "huascar-historic-relic",
      "naval-museum-gdynia",
      "museum-ships-holmen",
      "dutch-navy-museum",
      "sas-assegaai-submarine-museum",
      "clandestine-immigration-naval-museum",
    ],
    reusedSiteSlugs: [],
    shipSlugs: [
      "rocs-te-yang",
      "roks-seoul-ff-952",
      "kri-pasopati",
      "hmas-diamantina",
      "hmas-ovens",
      "hmas-castlemaine",
      "riachuelo-s22",
      "ara-presidente-sarmiento",
      "bap-abtao",
      "huascar",
      "orp-blyskawica",
      "hdms-peder-skram",
      "hdms-saelen",
      "hdms-sehested",
      "hnlms-abraham-crijnssen",
      "sas-assegaai",
      "ins-gal",
    ],
  },
  "global-catalog-expansion-batch-4": {
    expectedProjectRef: "ddsyfvmbxowseykvyozf",
    newSiteSlugs: [
      "hmcs-haida-national-historic-site",
      "pointe-au-pere-maritime-historic-site",
      "independence-seaport-museum",
      "ara-uruguay-museum-ship",
      "museo-submarino-obrien",
      "military-museum-suomenlinna",
      "seaplane-harbour",
      "m52-suduvis-museum-ship",
      "knm-narvik-museum-ship",
      "museo-scienza-milano",
      "galata-museo-del-mare",
      "cacilhas-naval-museum-centre",
      "flore-submarine-museum",
      "htms-prasae-memorial",
      "izmit-museum-ships",
      "whyalla-maritime-museum",
    ],
    reusedSiteSlugs: [],
    shipSlugs: [
      "hmcs-haida",
      "hmcs-onondaga",
      "uss-olympia-c-6",
      "uss-becuna-ss-319",
      "ara-uruguay",
      "submarino-obrien",
      "vesikko",
      "eml-lembit",
      "m52-suduvis",
      "hnoms-narvik-f304",
      "enrico-toti-s506",
      "nazario-sauro-s518",
      "nrp-barracuda-s164",
      "fragata-d-fernando-ii-e-gloria",
      "flore-s645",
      "htms-prasae-pf-2",
      "tcg-gayret-d352",
      "tcg-hizirreis-s342",
      "hmas-whyalla-j153",
    ],
  },
  "global-catalog-completion-batch-5": {
    expectedProjectRef: "ddsyfvmbxowseykvyozf",
    newSiteSlugs: [
      "submarine-force-museum", "uss-midway-museum", "battleship-iowa-museum",
      "battleship-missouri-memorial", "battleship-north-carolina", "nauticus",
      "battleship-new-jersey-museum", "uss-hornet-sea-air-space-museum",
      "uss-lexington-museum", "destroyer-escort-historical-museum",
      "uss-cod-submarine-memorial", "uss-lst-ship-memorial", "uss-lst-393-veterans-museum",
    ],
    reusedSiteSlugs: [],
    shipSlugs: [
      "uss-nautilus", "uss-midway", "uss-iowa", "uss-missouri", "uss-north-carolina",
      "uss-wisconsin", "uss-new-jersey", "uss-hornet-cv-12", "uss-lexington-cv-16",
      "uss-slater-de-766", "uss-cod-ss-224", "uss-lst-325", "uss-lst-393",
    ],
  },
  "global-catalog-completion-batch-6": {
    expectedProjectRef: "ddsyfvmbxowseykvyozf",
    newSiteSlugs: [
      "historic-ships-baltimore", "pacific-fleet-submarine-museum", "galveston-naval-museum",
      "uss-pampanito-museum", "kamin-science-center", "uss-orleck-naval-museum",
      "buffalo-naval-and-military-park", "saginaw-valley-naval-ship-museum",
      "uss-turner-joy-museum", "omsi", "hmcs-sackville-halifax",
    ],
    reusedSiteSlugs: [],
    shipSlugs: [
      "uss-constellation-1854", "uss-torsk-ss-423", "uss-bowfin-ss-287",
      "uss-cavalla-ss-244", "uss-stewart-de-238", "uss-pampanito-ss-383",
      "uss-requin-ss-481", "uss-orleck-dd-886", "uss-the-sullivans-dd-537",
      "uss-little-rock-clg-4", "uss-croaker-ss-246", "uss-edson-dd-946",
      "uss-turner-joy-dd-951", "uss-blueback-ss-581", "hmcs-sackville",
    ],
  },
  "global-catalog-completion-batch-7": {
    expectedProjectRef: "ddsyfvmbxowseykvyozf",
    newSiteSlugs: [
      "wilhelm-bauer-museum", "royal-navy-museums-hartlepool", "hms-unicorn-dundee",
      "swedish-naval-museum-karlskrona", "gorch-fock-i-museum", "german-naval-museum",
      "royal-norwegian-navy-museum",
    ],
    reusedSiteSlugs: [],
    shipSlugs: [
      "wilhelm-bauer-u-2540", "hms-trincomalee", "hms-unicorn-1824", "jarramas",
      "hswms-bremon-m55", "hswms-vastervik-r136", "gorch-fock-i", "d186-molders",
      "u-10-s189", "weilheim-m1077", "s71-gepard", "knm-utstein-s302",
    ],
  },
  "global-catalog-completion-batch-8": {
    expectedProjectRef: "ddsyfvmbxowseykvyozf",
    newSiteSlugs: [
      "espadon-submarine-museum", "cite-des-sciences", "park-of-military-history-pivka",
      "forum-marinum", "velos-floating-naval-museum", "torrevieja-floating-museum",
    ],
    reusedSiteSlugs: ["dutch-navy-museum", "naval-museum-gdynia"],
    shipSlugs: [
      "hnlms-tonijn", "hnlms-schorpioen", "espadon", "argonaute-s636", "p-913-zeta",
      "orp-sokol", "karjala-04", "keihassalmi-05", "hs-velos-d16", "delfin-s61",
    ],
  },
  "global-catalog-completion-batch-9": {
    expectedProjectRef: "ddsyfvmbxowseykvyozf",
    newSiteSlugs: [
      "ins-khukri-vessel-museum", "pla-navy-museum-qingdao", "canakkale-naval-museum",
      "melaka-submarine-museum", "pakistan-maritime-museum", "d2-narodovolets-museum",
      "museum-of-the-world-ocean-naval-centre", "s56-memorial-submarine", "k21-memorial-submarine",
    ],
    reusedSiteSlugs: ["espaco-cultural-da-marinha"],
    shipSlugs: [
      "ins-khukri-p49", "plan-anshan-101", "changzheng-1-401", "navio-museu-bauru",
      "tcg-ulucalireis-s338", "ouessant-s623", "pns-hangor-s131", "d2-narodovolets",
      "b413-submarine", "s56-submarine", "k21-submarine",
    ],
  },
};

const stableValue = (value: unknown): unknown => {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, item]) => [key, stableValue(item)]),
    );
  }
  return value;
};

export const getCanonicalDigest = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(stableValue(value))).digest("hex");

export const normalizeCatalogCoordinate = (value: string) => {
  const match = value.trim().match(/^([+-]?)(\d+)(?:\.(\d+))?$/);
  if (!match) throw new Error(`Invalid catalog coordinate representation: ${value}`);
  const [, sign, integerPart, fractionalPart = ""] = match;
  const integer = integerPart.replace(/^0+(?=\d)/, "");
  const fraction = fractionalPart.replace(/0+$/, "");
  const isZero = integer === "0" && fraction.length === 0;
  return `${sign === "-" && !isZero ? "-" : ""}${integer}${fraction ? `.${fraction}` : ""}`;
};

export const getCanonicalSiteDigest = (site: BasicCatalogSite) => getCanonicalDigest({
  ...site,
  latitude: normalizeCatalogCoordinate(site.latitude),
  longitude: normalizeCatalogCoordinate(site.longitude),
});

export const getCatalogSiteId = (slug: string) => `catalog-site-${slug}`;
export const getCatalogShipId = (slug: string) => `catalog-ship-${slug}`;

const assertUnique = (values: string[], label: string) => {
  const duplicate = values.find((value, index) => values.indexOf(value) !== index);
  if (duplicate) throw new Error(`Duplicate ${label}: ${duplicate}`);
};

const assertExactScope = (actual: string[], expected: readonly string[], label: string) => {
  const sortedActual = [...actual].sort();
  const sortedExpected = [...expected].sort();
  if (JSON.stringify(sortedActual) !== JSON.stringify(sortedExpected)) {
    throw new Error(`${label} does not match the approved batch allowlist.`);
  }
};

const assertStatusEvidence = (record: BasicCatalogSite | BasicCatalogShip) => {
  if (record.openStatus !== "UNKNOWN" && (!record.statusUpdatedAt || !record.statusSourceUrl)) {
    throw new Error(`${record.slug} has a non-UNKNOWN status without dated source evidence.`);
  }
};

const assertHttpsUrl = (value: string, label: string) => {
  const url = new URL(value);
  if (url.protocol !== "https:") throw new Error(`${label} must use HTTPS.`);
};

const assertBasicText = (record: BasicCatalogSite | BasicCatalogShip) => {
  for (const [field, value] of [
    ["name", record.name],
    ["summary", record.summary],
    ["country", record.country],
    ["sourceNotes", record.sourceNotes],
  ]) {
    if (!value.trim()) throw new Error(`${record.slug} is missing Basic field ${field}.`);
  }
  if ("address" in record && record.address !== undefined && !record.address.trim()) {
    throw new Error(`${record.slug} has a blank optional address.`);
  }
  assertHttpsUrl(record.officialWebsite, `${record.slug} officialWebsite`);
  if (record.statusSourceUrl) assertHttpsUrl(record.statusSourceUrl, `${record.slug} statusSourceUrl`);
};

const assertCoordinates = (site: BasicCatalogSite) => {
  const latitude = Number(site.latitude);
  const longitude = Number(site.longitude);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    throw new Error(`${site.slug} has an invalid latitude.`);
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new Error(`${site.slug} has an invalid longitude.`);
  }
};

export const validateCatalogInsertionBatch = (batch: CatalogInsertionBatch) => {
  const scope = approvedCatalogInsertionScopes[batch.key];
  if (!scope) throw new Error(`Catalog batch is not approved: ${batch.key}`);
  if (batch.expectedProjectRef !== scope.expectedProjectRef) {
    throw new Error(`Catalog batch project identity does not match its approved scope.`);
  }

  assertExactScope(batch.sites.map((site) => site.slug), scope.newSiteSlugs, "New MuseumSite scope");
  assertExactScope(batch.reusedSiteSlugs, scope.reusedSiteSlugs, "Reused MuseumSite scope");
  assertExactScope(batch.ships.map((ship) => ship.slug), scope.shipSlugs, "Ship scope");
  assertUnique(batch.sites.map((site) => site.slug), "MuseumSite slug");
  assertUnique(batch.sites.map((site) => site.id), "MuseumSite ID");
  assertUnique(batch.sites.map((site) => site.name.toLocaleLowerCase("en")), "MuseumSite name");
  assertUnique(batch.ships.map((ship) => ship.slug), "Ship slug");
  assertUnique(batch.ships.map((ship) => ship.id), "Ship ID");
  assertUnique(batch.ships.map((ship) => ship.name.toLocaleLowerCase("en")), "Ship name");
  assertUnique(
    batch.ships.map((ship) => `${ship.country.toLocaleLowerCase("en")}|${ship.name.toLocaleLowerCase("en")}|${ship.hullNumber?.toLocaleLowerCase("en") ?? ""}`),
    "Ship identity",
  );
  const newSiteSlugs = new Set(batch.sites.map((site) => site.slug));
  if (batch.reusedSiteSlugs.some((slug) => newSiteSlugs.has(slug))) {
    throw new Error("A MuseumSite cannot be both inserted and reused in one batch.");
  }
  assertUnique([...batch.sites.map((site) => site.id), ...batch.ships.map((ship) => ship.id)], "catalog ID");

  const siteSlugs = new Set([...batch.sites.map((site) => site.slug), ...batch.reusedSiteSlugs]);
  for (const site of batch.sites) {
    if (site.id !== getCatalogSiteId(site.slug)) throw new Error(`${site.slug} has a non-deterministic ID.`);
    if (site.heroImageUrl !== "/placeholder-site.svg" && site.heroImageUrl !== `/images/sites/${site.slug}/hero.webp`) {
      throw new Error(`${site.slug} has an invalid Basic site hero path.`);
    }
    assertCoordinates(site);
    assertBasicText(site);
    assertStatusEvidence(site);
  }
  for (const ship of batch.ships) {
    if (ship.id !== getCatalogShipId(ship.slug)) throw new Error(`${ship.slug} has a non-deterministic ID.`);
    if (!siteSlugs.has(ship.siteSlug)) throw new Error(`${ship.slug} references an unapproved MuseumSite.`);
    if (ship.heroImageUrl !== "/placeholder-ship.svg" && ship.heroImageUrl !== `/images/ships/${ship.slug}/hero.webp`) {
      throw new Error(`${ship.slug} has an invalid Basic ship hero path.`);
    }
    assertBasicText(ship);
    assertStatusEvidence(ship);
  }
};

const findCollision = (
  existing: CatalogRecordSnapshot[],
  input: BasicCatalogSite | BasicCatalogShip,
) => existing.find((record) =>
  record.slug === input.slug
  || record.id === input.id
  || record.name.toLocaleLowerCase("en") === input.name.toLocaleLowerCase("en"));

export const planCatalogInsertion = (batch: CatalogInsertionBatch, state: CatalogState): CatalogInsertionPlan => {
  validateCatalogInsertionBatch(batch);
  const existingSitesBySlug = new Map(state.sites.map((site) => [site.slug, site]));
  const reusedSiteSlugs = batch.reusedSiteSlugs.filter((slug) => {
    if (!existingSitesBySlug.has(slug)) throw new Error(`Approved reused MuseumSite does not exist: ${slug}`);
    return true;
  });
  const skippedSiteSlugs: string[] = [];
  const skippedShipSlugs: string[] = [];
  const siteInserts = batch.sites.filter((site) => {
    const digest = getCanonicalSiteDigest(site);
    const collision = findCollision(state.sites, site);
    if (!collision) return true;
    if (collision.slug === site.slug && collision.id === site.id && collision.canonicalDigest === digest) {
      skippedSiteSlugs.push(site.slug);
      return false;
    }
    throw new Error(`MuseumSite identity collision: ${site.slug}`);
  });
  const shipInserts = batch.ships.filter((ship) => {
    const digest = getCanonicalDigest(ship);
    const collision = findCollision(state.ships, ship);
    if (!collision) return true;
    if (
      collision.slug === ship.slug
      && collision.id === ship.id
      && collision.siteSlug === ship.siteSlug
      && collision.canonicalDigest === digest
    ) {
      skippedShipSlugs.push(ship.slug);
      return false;
    }
    throw new Error(`Ship identity collision: ${ship.slug}`);
  });

  return {
    siteInserts,
    shipInserts,
    reusedSiteSlugs,
    skippedSiteSlugs,
    skippedShipSlugs,
    writeCount: siteInserts.length + shipInserts.length,
  };
};

export const getSupabaseProjectRef = (databaseUrl: string) => {
  const hostname = new URL(databaseUrl).hostname;
  const directMatch = hostname.match(/^db\.([a-z0-9]+)\.supabase\.co$/i);
  if (directMatch) return directMatch[1];
  const poolerMatch = new URL(databaseUrl).username.match(/^postgres\.([a-z0-9]+)$/i);
  return poolerMatch?.[1] ?? null;
};

export const assertDatabaseProjectIdentity = (databaseUrls: string[], expectedProjectRef: string) => {
  if (databaseUrls.length === 0) throw new Error("Database project identity was not provided.");
  const projectRefs = databaseUrls.map(getSupabaseProjectRef);
  if (projectRefs.some((projectRef) => projectRef !== expectedProjectRef)) {
    throw new Error("Configured database URL does not match the approved Supabase project.");
  }
};

export const assertExactProjectIdentity = (databaseUrl: string, expectedProjectRef: string) => {
  const actualProjectRef = getSupabaseProjectRef(databaseUrl);
  if (actualProjectRef !== expectedProjectRef) {
    throw new Error("Configured database does not match the exact approved Supabase project.");
  }
};

export type CatalogInsertionAdapter = {
  readState: () => Promise<CatalogState>;
  writePrivateSnapshot: (state: CatalogState) => Promise<string>;
  transaction: <T>(work: (adapter: Pick<CatalogInsertionAdapter, "readState" | "insertSite" | "insertShip">) => Promise<T>) => Promise<T>;
  insertSite: (site: BasicCatalogSite) => Promise<void>;
  insertShip: (ship: BasicCatalogShip) => Promise<void>;
};

export const executeCatalogInsertion = async (
  adapter: CatalogInsertionAdapter,
  batch: CatalogInsertionBatch,
  options: { databaseUrls?: string[] } = {},
) => {
  validateCatalogInsertionBatch(batch);
  if (batch.expectedProjectRef !== "local-fixture") {
    assertDatabaseProjectIdentity(options.databaseUrls ?? [], batch.expectedProjectRef);
  }
  const before = await adapter.readState();
  const snapshotPath = await adapter.writePrivateSnapshot(before);
  if (!snapshotPath.replaceAll("\\", "/").startsWith(".local/catalog-snapshots/")) {
    throw new Error("Catalog snapshot must stay under .local/catalog-snapshots/.");
  }

  const result = await adapter.transaction(async (transaction) => {
    const transactionBefore = await transaction.readState();
    const plan = planCatalogInsertion(batch, transactionBefore);
    for (const site of plan.siteInserts) await transaction.insertSite(site);
    for (const ship of plan.shipInserts) await transaction.insertShip(ship);
    const after = await transaction.readState();
    if (after.communityIsolationDigest !== transactionBefore.communityIsolationDigest) {
      throw new Error("Community isolation check failed.");
    }
    if (after.catalogIsolationDigest !== transactionBefore.catalogIsolationDigest) {
      throw new Error("Out-of-scope catalog isolation check failed.");
    }
    const repeatPlan = planCatalogInsertion(batch, after);
    if (repeatPlan.writeCount !== 0) throw new Error("Catalog insertion is not logically idempotent.");
    return { plan, repeatPlan };
  });

  return { snapshotPath, ...result };
};
