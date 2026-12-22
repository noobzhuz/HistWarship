import "../scripts/require-development";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { Prisma, PrismaClient } from "@prisma/client";

import catalogHeroImages from "../content/catalog-hero-images.json";
import imageAttributions from "../content/image-attributions.json";

const EXPECTED_PROJECT_REF = "ddsyfvmbxowseykvyozf";
const EXPECTED_SHIP_COUNT = 132;
const EXPECTED_SITE_COUNT = 99;
const EXECUTE = process.argv.includes("--execute");
const prisma = new PrismaClient();

type HeroUpdate = { slug: string; path: string };

const stable = (value: unknown) => JSON.stringify(value, (_, item) =>
  typeof item === "bigint" ? item.toString() : item,
);
const digest = (value: unknown) => createHash("sha256").update(stable(value)).digest("hex");

const projectRefFromUrl = (raw: string) => {
  const url = new URL(raw);
  assert.ok(
    url.hostname.endsWith(".supabase.co") || url.hostname.endsWith(".supabase.com"),
    "Configured database is not a recognized Supabase target.",
  );
  return url.hostname.match(/^db\.([a-z0-9]+)\.supabase\.co$/i)?.[1]
    ?? decodeURIComponent(url.username).match(/^postgres\.([a-z0-9]+)$/i)?.[1]
    ?? null;
};

const verifyProject = () => {
  assert.ok(process.env.DATABASE_URL, "DATABASE_URL is required.");
  assert.ok(process.env.DIRECT_URL, "DIRECT_URL is required.");
  const pooled = projectRefFromUrl(process.env.DATABASE_URL);
  const direct = projectRefFromUrl(process.env.DIRECT_URL);
  assert.equal(pooled, EXPECTED_PROJECT_REF, "DATABASE_URL points to an unauthorized project.");
  assert.equal(direct, EXPECTED_PROJECT_REF, "DIRECT_URL points to an unauthorized project.");
  return EXPECTED_PROJECT_REF;
};

const readCatalog = (client: Prisma.TransactionClient | PrismaClient) => Promise.all([
  client.museumSite.findMany({
    include: { ships: { orderBy: { slug: "asc" }, select: { id: true, slug: true } } },
    orderBy: { slug: "asc" },
  }),
  client.ship.findMany({
    include: { site: { select: { id: true, slug: true } } },
    orderBy: { slug: "asc" },
  }),
]);

const readCommunity = (client: Prisma.TransactionClient | PrismaClient) => Promise.all([
  client.userProfile.findMany({ orderBy: { id: "asc" } }),
  client.postTag.findMany({ orderBy: { id: "asc" } }),
  client.post.findMany({ include: { tags: { orderBy: { id: "asc" }, select: { id: true } } }, orderBy: { id: "asc" } }),
  client.comment.findMany({ orderBy: { id: "asc" } }),
  client.editProposal.findMany({ orderBy: { id: "asc" } }),
]);

const protectedCatalogView = (catalog: Awaited<ReturnType<typeof readCatalog>>) =>
  catalog.map((records) => records.map((record) =>
    Object.fromEntries(Object.entries(record).filter(([field]) => field !== "heroImageUrl")),
  ));

const updates = () => ({
  ships: Object.entries(catalogHeroImages.ships).map(([slug, imagePath]) => ({ slug, path: imagePath })),
  sites: Object.entries(catalogHeroImages.sites).map(([slug, imagePath]) => ({ slug, path: imagePath })),
});

const validateTargets = (
  catalog: Awaited<ReturnType<typeof readCatalog>>,
  targets: ReturnType<typeof updates>,
) => {
  const [sites, ships] = catalog;
  assert.equal(ships.length, EXPECTED_SHIP_COUNT, "Unexpected Ship baseline.");
  assert.equal(sites.length, EXPECTED_SITE_COUNT, "Unexpected MuseumSite baseline.");
  const shipBySlug = new Map(ships.map((record) => [record.slug, record]));
  const siteBySlug = new Map(sites.map((record) => [record.slug, record]));
  const manifest = imageAttributions as Record<string, { entityType: string; entitySlug: string }>;
  for (const [entityType, records, bySlug] of [
    ["ship", targets.ships, shipBySlug],
    ["museumSite", targets.sites, siteBySlug],
  ] as const) {
    for (const target of records) {
      const record = bySlug.get(target.slug);
      assert.ok(record, `Missing ${entityType} target ${target.slug}.`);
      assert.ok(
        record.heroImageUrl === (entityType === "ship" ? "/placeholder-ship.svg" : "/placeholder-site.svg")
          || record.heroImageUrl === target.path,
        `${target.slug} has an unexpected existing hero path.`,
      );
      assert.ok(existsSync(`public${target.path}`), `Missing local image ${target.path}.`);
      assert.deepEqual(
        manifest[target.path],
        { ...manifest[target.path], entityType, entitySlug: target.slug },
        `Attribution association mismatch for ${target.slug}.`,
      );
    }
  }
};

const plan = (catalog: Awaited<ReturnType<typeof readCatalog>>, targets: ReturnType<typeof updates>) => {
  const [sites, ships] = catalog;
  const siteBySlug = new Map(sites.map((record) => [record.slug, record]));
  const shipBySlug = new Map(ships.map((record) => [record.slug, record]));
  return {
    ships: targets.ships.filter((target) => shipBySlug.get(target.slug)?.heroImageUrl !== target.path),
    sites: targets.sites.filter((target) => siteBySlug.get(target.slug)?.heroImageUrl !== target.path),
  };
};

const writeSnapshot = async (
  projectRef: string,
  catalog: Awaited<ReturnType<typeof readCatalog>>,
  community: Awaited<ReturnType<typeof readCommunity>>,
  intended: ReturnType<typeof plan>,
) => {
  const directory = path.join(process.cwd(), ".local", "catalog-snapshots");
  await mkdir(directory, { recursive: true });
  const filename = `hero-coverage-pre-${new Date().toISOString().replaceAll(":", "-")}.json`;
  const snapshotPath = path.join(directory, filename);
  await writeFile(snapshotPath, `${stable({ projectRef, capturedAt: new Date().toISOString(), intended, catalog, community })}\n`, { flag: "wx" });
  return path.relative(process.cwd(), snapshotPath);
};

const updateSql = (table: "Ship" | "MuseumSite", records: HeroUpdate[]) => {
  if (records.length === 0) return null;
  const values = Prisma.join(records.map((record) =>
    Prisma.sql`(CAST(${record.slug} AS text), CAST(${record.path} AS text))`,
  ));
  return Prisma.sql`
    UPDATE ${Prisma.raw(`"${table}"`)} AS target
    SET "heroImageUrl" = payload.path
    FROM (VALUES ${values}) AS payload(slug, path)
    WHERE target.slug = payload.slug
      AND target."heroImageUrl" IS DISTINCT FROM payload.path
  `;
};

const main = async () => {
  const projectRef = verifyProject();
  const targets = updates();
  const beforeCatalog = await readCatalog(prisma);
  const beforeCommunity = await readCommunity(prisma);
  validateTargets(beforeCatalog, targets);
  const intended = plan(beforeCatalog, targets);
  const beforeProtectedDigest = digest(protectedCatalogView(beforeCatalog));
  const beforeCommunityDigest = digest(beforeCommunity);

  console.log(JSON.stringify({
    mode: EXECUTE ? "execute" : "dry-run",
    projectRef,
    baseline: { ships: beforeCatalog[1].length, sites: beforeCatalog[0].length },
    intendedWrites: { ships: intended.ships.length, sites: intended.sites.length, total: intended.ships.length + intended.sites.length },
    shipSlugs: intended.ships.map((record) => record.slug),
    siteSlugs: intended.sites.map((record) => record.slug),
  }, null, 2));

  if (!EXECUTE) return;
  const snapshotPath = await writeSnapshot(projectRef, beforeCatalog, beforeCommunity, intended);
  const result = await prisma.$transaction(async (tx) => {
    const shipSql = updateSql("Ship", intended.ships);
    const siteSql = updateSql("MuseumSite", intended.sites);
    const shipWrites = shipSql ? await tx.$executeRaw(shipSql) : 0;
    const siteWrites = siteSql ? await tx.$executeRaw(siteSql) : 0;
    assert.equal(shipWrites, intended.ships.length, "Unexpected Ship write count.");
    assert.equal(siteWrites, intended.sites.length, "Unexpected MuseumSite write count.");
    return { shipWrites, siteWrites };
  }, { timeout: 30_000 });

  const afterCatalog = await readCatalog(prisma);
  const afterCommunity = await readCommunity(prisma);
  validateTargets(afterCatalog, targets);
  assert.equal(digest(protectedCatalogView(afterCatalog)), beforeProtectedDigest, "A non-image catalog field changed.");
  assert.equal(digest(afterCommunity), beforeCommunityDigest, "Community data changed.");
  const remaining = plan(afterCatalog, targets);
  assert.equal(remaining.ships.length + remaining.sites.length, 0, "Hero paths failed readback verification.");
  console.log(JSON.stringify({ snapshotPath, ...result, readbackPlannedWrites: 0 }, null, 2));
};

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
