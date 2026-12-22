import "../scripts/require-development";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { Prisma, PrismaClient, type MuseumSite, type Ship } from "@prisma/client";

import { ships, sites } from "./seed-data";
import { getShipCatalogUpdateData, getSiteCatalogUpdateData } from "./seed-mappings";

const BATCHES = {
  "step-8-3-1": {
    siteSlugs: ["united-states-naval-shipbuilding-museum", "battleship-cove"],
    shipSlugs: [
      "uss-salem",
      "uss-massachusetts",
      "uss-lionfish",
      "uss-joseph-p-kennedy-jr",
    ],
  },
  "step-8-3-2": {
    siteSlugs: ["hms-belfast-site", "portsmouth-historic-dockyard"],
    shipSlugs: ["hms-belfast", "hms-victory"],
  },
  "step-8-3-3": {
    siteSlugs: ["mikasa-park", "aurora-museum-ship", "maritiman"],
    shipSlugs: ["mikasa", "aurora", "hswms-smaland"],
  },
  "step-8-3-4-urls": {
    siteSlugs: ["maritiman"],
    shipSlugs: ["hswms-smaland"],
  },
  "step-8-4-2-images": {
    siteSlugs: [
      "united-states-naval-shipbuilding-museum",
      "battleship-cove",
      "hms-belfast-site",
      "portsmouth-historic-dockyard",
      "mikasa-park",
      "aurora-museum-ship",
      "maritiman",
    ],
    shipSlugs: [
      "uss-salem",
      "uss-massachusetts",
      "uss-lionfish",
      "uss-joseph-p-kennedy-jr",
      "hms-belfast",
      "hms-victory",
      "mikasa",
      "aurora",
      "hswms-smaland",
    ],
  },
} as const;

type BatchName = keyof typeof BATCHES;

const getOption = (name: string) => {
  const prefix = `--${name}=`;
  return process.argv.find((argument) => argument.startsWith(prefix))?.slice(prefix.length);
};

const requestedBatch = getOption("batch") ?? "step-8-3-1";
assert.ok(requestedBatch in BATCHES, `Unknown catalog update batch: ${requestedBatch}.`);

const BATCH_NAME = requestedBatch as BatchName;
const IS_FOCUSED_URL_CLEANUP = BATCH_NAME === "step-8-3-4-urls";
const IS_FOCUSED_IMAGE_UPDATE = BATCH_NAME === "step-8-4-2-images";
const TARGET_SITE_SLUGS: readonly string[] = BATCHES[BATCH_NAME].siteSlugs;
const TARGET_SHIP_SLUGS: readonly string[] = BATCHES[BATCH_NAME].shipSlugs;

type TransactionClient = Prisma.TransactionClient;
type JsonRecord = Record<string, unknown>;

const prisma = new PrismaClient();

const stableJson = (value: unknown) => JSON.stringify(value, null, 2);
const digest = (value: unknown) => createHash("sha256").update(stableJson(value)).digest("hex");
const normalize = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const getSupabaseProjectRef = () => {
  const databaseUrl = process.env.DATABASE_URL;
  const directUrl = process.env.DIRECT_URL;

  assert.ok(databaseUrl, "DATABASE_URL is required.");
  assert.ok(directUrl, "DIRECT_URL is required for Supabase project verification.");

  const extract = (rawUrl: string) => {
    const url = new URL(rawUrl);
    const directMatch = url.hostname.match(/^db\.([a-z0-9]+)\.supabase\.co$/i);
    const poolUserMatch = decodeURIComponent(url.username).match(/^postgres\.([a-z0-9]+)$/i);

    assert.ok(
      url.hostname.endsWith(".supabase.co") || url.hostname.endsWith(".supabase.com"),
      "Configured database is not recognized as a Supabase target.",
    );

    return directMatch?.[1] ?? poolUserMatch?.[1] ?? null;
  };

  const databaseProjectRef = extract(databaseUrl);
  const directProjectRef = extract(directUrl);

  assert.ok(databaseProjectRef, "Could not identify the Supabase project from DATABASE_URL.");
  assert.ok(directProjectRef, "Could not identify the Supabase project from DIRECT_URL.");
  assert.equal(
    databaseProjectRef,
    directProjectRef,
    "DATABASE_URL and DIRECT_URL identify different Supabase projects.",
  );

  const expectedProjectRef = getOption("expected-project-ref");
  if (expectedProjectRef) {
    assert.equal(
      databaseProjectRef,
      expectedProjectRef,
      "Configured database does not match the explicitly authorized Supabase project.",
    );
  }

  return databaseProjectRef;
};

const targetSiteSeeds = TARGET_SITE_SLUGS.map((slug) => {
  const site = sites.find((candidate) => candidate.slug === slug);
  assert.ok(site, `Missing approved site seed data for ${slug}.`);
  return site;
});

const targetShipSeeds = TARGET_SHIP_SLUGS.map((slug) => {
  const ship = ships.find((candidate) => candidate.slug === slug);
  assert.ok(ship, `Missing approved ship seed data for ${slug}.`);
  return ship;
});

const readTargetSites = (tx: TransactionClient) =>
  tx.museumSite.findMany({
    where: { slug: { in: [...TARGET_SITE_SLUGS] } },
    include: {
      ships: {
        orderBy: { slug: "asc" },
        select: { id: true, slug: true },
      },
    },
    orderBy: { slug: "asc" },
  });

const readTargetShips = (tx: TransactionClient) =>
  tx.ship.findMany({
    where: { slug: { in: [...TARGET_SHIP_SLUGS] } },
    include: {
      site: { select: { id: true, slug: true } },
    },
    orderBy: { slug: "asc" },
  });

const validateTargets = (
  databaseSites: Awaited<ReturnType<typeof readTargetSites>>,
  databaseShips: Awaited<ReturnType<typeof readTargetShips>>,
) => {
  assert.equal(databaseSites.length, TARGET_SITE_SLUGS.length, "Not all target MuseumSites exist.");
  assert.equal(databaseShips.length, TARGET_SHIP_SLUGS.length, "Not all target Ships exist.");

  const databaseSiteBySlug = new Map(databaseSites.map((site) => [site.slug, site]));
  const databaseShipBySlug = new Map(databaseShips.map((ship) => [ship.slug, ship]));

  for (const seed of targetSiteSeeds) {
    const databaseSite = databaseSiteBySlug.get(seed.slug);
    assert.ok(databaseSite, `Missing target MuseumSite ${seed.slug}.`);
    assert.deepEqual(
      databaseSite.ships.map((ship) => ship.slug).sort(),
      [...seed.shipSlugs].sort(),
      `Unexpected Ship relationships for MuseumSite ${seed.slug}.`,
    );
  }

  for (const seed of targetShipSeeds) {
    const databaseShip = databaseShipBySlug.get(seed.slug);
    assert.ok(databaseShip, `Missing target Ship ${seed.slug}.`);
    assert.equal(
      databaseShip.site.slug,
      seed.siteSlug,
      `Unexpected MuseumSite relationship for Ship ${seed.slug}.`,
    );
  }
};

const siteInvariantView = (site: Awaited<ReturnType<typeof readTargetSites>>[number]) => ({
  id: site.id,
  slug: site.slug,
  name: site.name,
  city: site.city,
  region: site.region,
  country: site.country,
  latitude: site.latitude,
  longitude: site.longitude,
  heroImageUrl: site.heroImageUrl,
  galleryImages: site.galleryImages,
  createdAt: site.createdAt,
  ships: site.ships,
});

const shipInvariantView = (ship: Awaited<ReturnType<typeof readTargetShips>>[number]) => ({
  id: ship.id,
  slug: ship.slug,
  name: ship.name,
  alternateNames: ship.alternateNames,
  shipClass: ship.shipClass,
  type: ship.type,
  typeLabel: ship.typeLabel,
  nation: ship.nation,
  country: ship.country,
  launchedYear: ship.launchedYear,
  heroImageUrl: ship.heroImageUrl,
  galleryImages: ship.galleryImages,
  siteId: ship.siteId,
  site: ship.site,
  createdAt: ship.createdAt,
});

const focusedSiteProtectedView = (
  site: Awaited<ReturnType<typeof readTargetSites>>[number],
) =>
  Object.fromEntries(
    Object.entries(site).filter(
      ([field]) => !["officialWebsite", "statusSourceUrl", "updatedAt"].includes(field),
    ),
  );

const focusedShipProtectedView = (
  ship: Awaited<ReturnType<typeof readTargetShips>>[number],
) =>
  Object.fromEntries(
    Object.entries(ship).filter(([field]) => !["statusSourceUrl", "updatedAt"].includes(field)),
  );

const imageSiteProtectedView = (
  site: Awaited<ReturnType<typeof readTargetSites>>[number],
) =>
  Object.fromEntries(
    Object.entries(site).filter(([field]) => !["heroImageUrl", "updatedAt"].includes(field)),
  );

const imageShipProtectedView = (
  ship: Awaited<ReturnType<typeof readTargetShips>>[number],
) =>
  Object.fromEntries(
    Object.entries(ship).filter(([field]) => !["heroImageUrl", "updatedAt"].includes(field)),
  );

const assertMappedFields = (
  actual: MuseumSite | Ship,
  expected: JsonRecord,
  label: string,
) => {
  for (const [field, value] of Object.entries(expected)) {
    if (value === undefined) continue;
    assert.deepEqual(
      normalize((actual as unknown as JsonRecord)[field]),
      normalize(value),
      `Persisted field mismatch for ${label}.${field}.`,
    );
  }
};

const readOtherCatalogFingerprint = async (tx: TransactionClient) => {
  const [otherSites, otherShips] = await Promise.all([
    tx.museumSite.findMany({
      where: { slug: { notIn: [...TARGET_SITE_SLUGS] } },
      include: {
        ships: {
          orderBy: { slug: "asc" },
          select: { id: true, slug: true },
        },
      },
      orderBy: { slug: "asc" },
    }),
    tx.ship.findMany({
      where: { slug: { notIn: [...TARGET_SHIP_SLUGS] } },
      include: { site: { select: { id: true, slug: true } } },
      orderBy: { slug: "asc" },
    }),
  ]);

  return {
    siteCount: otherSites.length,
    shipCount: otherShips.length,
    digest: digest({ otherSites, otherShips }),
  };
};

const readCommunityFingerprint = async (tx: TransactionClient) => {
  const [profiles, tags, posts, comments, proposals] = await Promise.all([
    tx.userProfile.findMany({ orderBy: { id: "asc" } }),
    tx.postTag.findMany({ orderBy: { id: "asc" } }),
    tx.post.findMany({
      include: { tags: { orderBy: { id: "asc" }, select: { id: true } } },
      orderBy: { id: "asc" },
    }),
    tx.comment.findMany({ orderBy: { id: "asc" } }),
    tx.editProposal.findMany({ orderBy: { id: "asc" } }),
  ]);

  return {
    counts: {
      profiles: profiles.length,
      tags: tags.length,
      posts: posts.length,
      comments: comments.length,
      proposals: proposals.length,
    },
    digest: digest({ profiles, tags, posts, comments, proposals }),
  };
};

const createSnapshot = async (
  projectRef: string,
  databaseSites: Awaited<ReturnType<typeof readTargetSites>>,
  databaseShips: Awaited<ReturnType<typeof readTargetShips>>,
) => {
  const snapshotDirectory = path.join(process.cwd(), ".local", "catalog-snapshots");
  const timestamp = new Date().toISOString().replaceAll(":", "-");
  const snapshotPath = path.join(snapshotDirectory, `${BATCH_NAME}-pre-${timestamp}.json`);

  await mkdir(snapshotDirectory, { recursive: true });
  await writeFile(
    snapshotPath,
    stableJson({
      batch: BATCH_NAME,
      capturedAt: new Date().toISOString(),
      supabaseProjectRef: projectRef,
      museumSites: databaseSites,
      ships: databaseShips,
    }),
    { encoding: "utf8", flag: "wx" },
  );

  return path.relative(process.cwd(), snapshotPath);
};

const applyCatalogUpdates = async (
  tx: TransactionClient,
  beforeSites: Awaited<ReturnType<typeof readTargetSites>>,
  beforeShips: Awaited<ReturnType<typeof readTargetShips>>,
) => {
  if (IS_FOCUSED_IMAGE_UPDATE) {
    let siteWrites = 0;
    let shipWrites = 0;

    for (const seed of targetSiteSeeds) {
      const databaseSite = beforeSites.find((site) => site.slug === seed.slug);
      assert.ok(databaseSite);
      if (databaseSite.heroImageUrl !== seed.image) {
        await tx.museumSite.update({
          where: { slug: seed.slug },
          data: { heroImageUrl: seed.image },
        });
        siteWrites += 1;
      }
    }

    for (const seed of targetShipSeeds) {
      const databaseShip = beforeShips.find((ship) => ship.slug === seed.slug);
      assert.ok(databaseShip);
      if (databaseShip.heroImageUrl !== seed.image) {
        await tx.ship.update({
          where: { slug: seed.slug },
          data: { heroImageUrl: seed.image },
        });
        shipWrites += 1;
      }
    }

    return { siteWrites, shipWrites };
  }

  if (IS_FOCUSED_URL_CLEANUP) {
    const siteSeed = targetSiteSeeds[0];
    const shipSeed = targetShipSeeds[0];
    const databaseSite = beforeSites[0];
    const databaseShip = beforeShips[0];

    assert.equal(siteSeed.slug, "maritiman");
    assert.equal(shipSeed.slug, "hswms-smaland");
    assert.equal(databaseSite.slug, siteSeed.slug);
    assert.equal(databaseShip.slug, shipSeed.slug);

    let siteWrites = 0;
    let shipWrites = 0;

    if (
      databaseSite.officialWebsite !== siteSeed.officialWebsite ||
      databaseSite.statusSourceUrl !== siteSeed.statusSourceUrl
    ) {
      await tx.museumSite.update({
        where: { slug: siteSeed.slug },
        data: {
          officialWebsite: siteSeed.officialWebsite,
          statusSourceUrl: siteSeed.statusSourceUrl,
        },
      });
      siteWrites = 1;
    }

    if (databaseShip.statusSourceUrl !== shipSeed.statusSourceUrl) {
      await tx.ship.update({
        where: { slug: shipSeed.slug },
        data: { statusSourceUrl: shipSeed.statusSourceUrl },
      });
      shipWrites = 1;
    }

    return { siteWrites, shipWrites };
  }

  for (const site of targetSiteSeeds) {
    await tx.museumSite.update({
      where: { slug: site.slug },
      data: getSiteCatalogUpdateData(site),
    });
  }

  for (const ship of targetShipSeeds) {
    await tx.ship.update({
      where: { slug: ship.slug },
      data: getShipCatalogUpdateData(ship),
    });
  }

  return { siteWrites: targetSiteSeeds.length, shipWrites: targetShipSeeds.length };
};

const verifyApprovedContent = (
  databaseSites: Awaited<ReturnType<typeof readTargetSites>>,
  databaseShips: Awaited<ReturnType<typeof readTargetShips>>,
) => {
  const databaseSiteBySlug = new Map(databaseSites.map((site) => [site.slug, site]));
  const databaseShipBySlug = new Map(databaseShips.map((ship) => [ship.slug, ship]));

  for (const seed of targetSiteSeeds) {
    const databaseSite = databaseSiteBySlug.get(seed.slug);
    assert.ok(databaseSite);
    assertMappedFields(databaseSite, getSiteCatalogUpdateData(seed), `MuseumSite ${seed.slug}`);
    if (IS_FOCUSED_IMAGE_UPDATE) {
      assert.equal(
        databaseSite.heroImageUrl,
        seed.image,
        `Persisted image mismatch for MuseumSite ${seed.slug}.`,
      );
    }
  }

  for (const seed of targetShipSeeds) {
    const databaseShip = databaseShipBySlug.get(seed.slug);
    assert.ok(databaseShip);
    assertMappedFields(databaseShip, getShipCatalogUpdateData(seed), `Ship ${seed.slug}`);
    if (IS_FOCUSED_IMAGE_UPDATE) {
      assert.equal(
        databaseShip.heroImageUrl,
        seed.image,
        `Persisted image mismatch for Ship ${seed.slug}.`,
      );
    }
  }
};

async function main() {
  const projectRef = getSupabaseProjectRef();
  console.log(`Target: Supabase project ${projectRef}; batch ${BATCH_NAME}.`);

  const result = await prisma.$transaction(
    async (tx) => {
      const [beforeSites, beforeShips, otherCatalogBefore, communityBefore] = await Promise.all([
        readTargetSites(tx),
        readTargetShips(tx),
        readOtherCatalogFingerprint(tx),
        readCommunityFingerprint(tx),
      ]);

      validateTargets(beforeSites, beforeShips);
      const snapshotPath = await createSnapshot(projectRef, beforeSites, beforeShips);

      const writeCounts = await applyCatalogUpdates(tx, beforeSites, beforeShips);

      const [afterSites, afterShips, otherCatalogAfter, communityAfter] = await Promise.all([
        readTargetSites(tx),
        readTargetShips(tx),
        readOtherCatalogFingerprint(tx),
        readCommunityFingerprint(tx),
      ]);

      validateTargets(afterSites, afterShips);
      verifyApprovedContent(afterSites, afterShips);

      if (!IS_FOCUSED_IMAGE_UPDATE) {
        assert.deepEqual(
          afterSites.map(siteInvariantView),
          beforeSites.map(siteInvariantView),
          "A protected MuseumSite identity, coordinate, image, or relationship changed.",
        );
        assert.deepEqual(
          afterShips.map(shipInvariantView),
          beforeShips.map(shipInvariantView),
          "A protected Ship identity, image, or relationship changed.",
        );
      } else {
        assert.deepEqual(
          afterSites.map(imageSiteProtectedView),
          beforeSites.map(imageSiteProtectedView),
          "A MuseumSite field outside the approved hero-image update changed.",
        );
        assert.deepEqual(
          afterShips.map(imageShipProtectedView),
          beforeShips.map(imageShipProtectedView),
          "A Ship field outside the approved hero-image update changed.",
        );
      }
      if (IS_FOCUSED_URL_CLEANUP) {
        assert.deepEqual(
          afterSites.map(focusedSiteProtectedView),
          beforeSites.map(focusedSiteProtectedView),
          "A Maritiman field outside the approved URL cleanup changed.",
        );
        assert.deepEqual(
          afterShips.map(focusedShipProtectedView),
          beforeShips.map(focusedShipProtectedView),
          "An HSwMS Småland field outside the approved URL cleanup changed.",
        );
      }
      assert.deepEqual(otherCatalogAfter, otherCatalogBefore, "An out-of-scope catalog record changed.");
      assert.deepEqual(communityAfter, communityBefore, "Community or profile data changed.");

      return {
        snapshotPath,
        updatedSites: afterSites.map(({ id, slug }) => ({ id, slug })),
        updatedShips: afterShips.map(({ id, slug }) => ({ id, slug })),
        otherCatalog: otherCatalogAfter,
        communityCounts: communityAfter.counts,
        writeCounts,
      };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 15_000,
      timeout: 60_000,
    },
  );

  console.log(`Snapshot: ${result.snapshotPath}`);
  console.log(`Updated MuseumSites: ${result.updatedSites.map((site) => site.slug).join(", ")}.`);
  console.log(`Updated Ships: ${result.updatedShips.map((ship) => ship.slug).join(", ")}.`);
  console.log(
    `Database writes: MuseumSites=${result.writeCounts.siteWrites}, Ships=${result.writeCounts.shipWrites}.`,
  );
  console.log(
    `Unchanged out-of-scope catalog: ${result.otherCatalog.siteCount} MuseumSites and ${result.otherCatalog.shipCount} Ships.`,
  );
  console.log(
    `Unchanged community rows: ${Object.entries(result.communityCounts)
      .map(([name, count]) => `${name}=${count}`)
      .join(", ")}.`,
  );
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error instanceof Error ? error.message : "Catalog update failed.");
    await prisma.$disconnect();
    process.exit(1);
  });
