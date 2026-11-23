import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import type { Prisma, PrismaClient } from "@prisma/client";

import {
  getCanonicalDigest,
  getCanonicalSiteDigest,
  type BasicCatalogShip,
  type BasicCatalogSite,
  type CatalogInsertionAdapter,
  type CatalogInsertionBatch,
  type CatalogRecordSnapshot,
  type CatalogState,
} from "./catalog-insertion";

type CatalogClient = PrismaClient | Prisma.TransactionClient;

export const CATALOG_INSERTION_TRANSACTION_OPTIONS = {
  timeout: 30_000,
} as const;

const requiredText = (value: string | null, field: string, slug: string) => {
  if (!value) throw new Error(`Persisted ${slug} is missing required Basic field ${field}.`);
  return value;
};

const canonicalSiteFromRow = (site: {
  id: string;
  slug: string;
  name: string;
  summary: string;
  city: string | null;
  country: string;
  address: string | null;
  latitude: Prisma.Decimal;
  longitude: Prisma.Decimal;
  officialWebsite: string | null;
  sourceNotes: string | null;
  openStatus: BasicCatalogSite["openStatus"];
  statusUpdatedAt: Date | null;
  statusSourceUrl: string | null;
  heroImageUrl: string | null;
}): BasicCatalogSite => ({
  id: site.id,
  slug: site.slug,
  name: site.name,
  summary: site.summary,
  city: requiredText(site.city, "city", site.slug),
  country: site.country,
  ...(site.address ? { address: site.address } : {}),
  latitude: site.latitude.toString(),
  longitude: site.longitude.toString(),
  officialWebsite: requiredText(site.officialWebsite, "officialWebsite", site.slug),
  sourceNotes: requiredText(site.sourceNotes, "sourceNotes", site.slug),
  openStatus: site.openStatus,
  ...(site.statusUpdatedAt ? { statusUpdatedAt: site.statusUpdatedAt } : {}),
  ...(site.statusSourceUrl ? { statusSourceUrl: site.statusSourceUrl } : {}),
  heroImageUrl: requiredText(site.heroImageUrl, "heroImageUrl", site.slug) as "/placeholder-site.svg",
});

const canonicalShipFromRow = (ship: {
  id: string;
  slug: string;
  name: string;
  summary: string;
  type: BasicCatalogShip["type"];
  typeLabel: string | null;
  country: string | null;
  site: { slug: string };
  officialWebsite: string | null;
  sourceNotes: string | null;
  openStatus: BasicCatalogShip["openStatus"];
  statusUpdatedAt: Date | null;
  statusSourceUrl: string | null;
  heroImageUrl: string | null;
  alternateNames: string[];
  hullNumber: string | null;
  shipClass: string | null;
  launchedYear: number | null;
}): BasicCatalogShip => ({
  id: ship.id,
  slug: ship.slug,
  name: ship.name,
  summary: ship.summary,
  type: ship.type,
  typeLabel: requiredText(ship.typeLabel, "typeLabel", ship.slug),
  country: requiredText(ship.country, "country", ship.slug),
  siteSlug: ship.site.slug,
  officialWebsite: requiredText(ship.officialWebsite, "officialWebsite", ship.slug),
  sourceNotes: requiredText(ship.sourceNotes, "sourceNotes", ship.slug),
  openStatus: ship.openStatus,
  ...(ship.statusUpdatedAt ? { statusUpdatedAt: ship.statusUpdatedAt } : {}),
  ...(ship.statusSourceUrl ? { statusSourceUrl: ship.statusSourceUrl } : {}),
  heroImageUrl: requiredText(ship.heroImageUrl, "heroImageUrl", ship.slug) as "/placeholder-ship.svg",
  ...(ship.alternateNames.length > 0 ? { alternateNames: ship.alternateNames } : {}),
  ...(ship.hullNumber ? { hullNumber: ship.hullNumber } : {}),
  ...(ship.shipClass ? { shipClass: ship.shipClass } : {}),
  ...(ship.launchedYear ? { launchedYear: ship.launchedYear } : {}),
});

export const createPrismaCatalogInsertionAdapter = (
  rootClient: PrismaClient,
  batch: CatalogInsertionBatch,
): CatalogInsertionAdapter => {
  const targetSiteSlugs = new Set(batch.sites.map((site) => site.slug));
  const targetShipSlugs = new Set(batch.ships.map((ship) => ship.slug));

  const buildAdapter = (client: CatalogClient): Omit<CatalogInsertionAdapter, "transaction" | "writePrivateSnapshot"> => ({
    readState: async (): Promise<CatalogState> => {
      const [sites, ships, profiles, posts, comments, tags, proposals] = await Promise.all([
        client.museumSite.findMany({ orderBy: { slug: "asc" } }),
        client.ship.findMany({ include: { site: { select: { slug: true } } }, orderBy: { slug: "asc" } }),
        client.userProfile.findMany({ select: { id: true, updatedAt: true }, orderBy: { id: "asc" } }),
        client.post.findMany({ select: { id: true, updatedAt: true }, orderBy: { id: "asc" } }),
        client.comment.findMany({ select: { id: true, updatedAt: true }, orderBy: { id: "asc" } }),
        client.postTag.findMany({ select: { id: true, slug: true }, orderBy: { id: "asc" } }),
        client.editProposal.findMany({ select: { id: true, status: true, reviewedAt: true }, orderBy: { id: "asc" } }),
      ]);
      const siteSnapshots: CatalogRecordSnapshot[] = sites.map((site) => ({
        id: site.id,
        slug: site.slug,
        name: site.name,
        canonicalDigest: targetSiteSlugs.has(site.slug)
          ? getCanonicalSiteDigest(canonicalSiteFromRow(site))
          : getCanonicalDigest(site),
      }));
      const shipSnapshots: CatalogRecordSnapshot[] = ships.map((ship) => ({
        id: ship.id,
        slug: ship.slug,
        name: ship.name,
        siteSlug: ship.site.slug,
        canonicalDigest: targetShipSlugs.has(ship.slug)
          ? getCanonicalDigest(canonicalShipFromRow(ship))
          : getCanonicalDigest(ship),
      }));

      return {
        sites: siteSnapshots,
        ships: shipSnapshots,
        catalogIsolationDigest: getCanonicalDigest({
          sites: sites.filter((site) => !targetSiteSlugs.has(site.slug)),
          ships: ships.filter((ship) => !targetShipSlugs.has(ship.slug)),
        }),
        communityIsolationDigest: getCanonicalDigest({ profiles, posts, comments, tags, proposals }),
      };
    },
    insertSite: async (site) => {
      await client.museumSite.create({ data: site });
    },
    insertShip: async (ship) => {
      const site = await client.museumSite.findUnique({ where: { slug: ship.siteSlug }, select: { id: true } });
      if (!site) throw new Error(`MuseumSite disappeared before inserting ${ship.slug}.`);
      const { siteSlug: _siteSlug, ...data } = ship;
      void _siteSlug;
      await client.ship.create({
        data: {
          ...data,
          alternateNames: ship.alternateNames ?? [],
          shipClass: ship.shipClass ?? null,
          hullNumber: ship.hullNumber ?? null,
          launchedYear: ship.launchedYear ?? null,
          siteId: site.id,
        },
      });
    },
  });

  const rootAdapter = buildAdapter(rootClient);
  return {
    ...rootAdapter,
    writePrivateSnapshot: async (state) => {
      const [sites, ships, profileCount, postCount, commentCount, tagCount, proposalCount] = await Promise.all([
        rootClient.museumSite.findMany({ orderBy: { slug: "asc" } }),
        rootClient.ship.findMany({ orderBy: { slug: "asc" } }),
        rootClient.userProfile.count(),
        rootClient.post.count(),
        rootClient.comment.count(),
        rootClient.postTag.count(),
        rootClient.editProposal.count(),
      ]);
      const directory = path.join(".local", "catalog-snapshots");
      await mkdir(directory, { recursive: true });
      const filename = `${batch.key}-${new Date().toISOString().replaceAll(":", "-")}.json`;
      const relativePath = path.join(directory, filename);
      const snapshot = {
        formatVersion: 1,
        batch: batch.key,
        expectedProjectRef: batch.expectedProjectRef,
        capturedAt: new Date().toISOString(),
        catalog: { sites, ships },
        counts: {
          sites: sites.length,
          ships: ships.length,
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
      };
      await writeFile(relativePath, `${JSON.stringify(snapshot, null, 2)}\n`, { encoding: "utf8", flag: "wx" });
      return relativePath;
    },
    transaction: async (work) => rootClient.$transaction(
      async (transactionClient) => {
        const transactionAdapter = buildAdapter(transactionClient);
        return work(transactionAdapter);
      },
      CATALOG_INSERTION_TRANSACTION_OPTIONS,
    ),
  };
};
