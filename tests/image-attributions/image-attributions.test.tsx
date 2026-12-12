import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { ImageCredit } from "@/components/image-credit";
import {
  getHeroImageAltText,
  getHeroImageObjectClass,
  getImageAttribution,
  imageAttributionEntries,
} from "@/lib/image-attributions";
import { ships, sites } from "@/prisma/seed-data";
import catalogHeroImages from "@/content/catalog-hero-images.json";

const allSeeds = [
  ...ships.map((ship) => ({ entityType: "ship", slug: ship.slug, image: ship.image })),
  ...sites.map((site) => ({ entityType: "museumSite", slug: site.slug, image: site.image })),
] as const;

const assertHttpsUrl = (value: string, label: string) => {
  const url = new URL(value);
  assert.equal(url.protocol, "https:", `${label} must use HTTPS.`);
};

test("all curated and expanded catalog heroes reference existing local WebP images with attribution", () => {
  const expanded = [
    ...Object.entries(catalogHeroImages.ships).map(([slug, image]) => ({ entityType: "ship", slug, image })),
    ...Object.entries(catalogHeroImages.sites).map(([slug, image]) => ({ entityType: "museumSite", slug, image })),
  ] as const;
  const expected = [...allSeeds, ...expanded];
  assert.equal(allSeeds.length, 16);
  assert.equal(imageAttributionEntries.length, allSeeds.length + expanded.length);

  for (const seed of expected) {
    assert.match(seed.image, /^\/images\/(ships|sites)\/[a-z0-9-]+\/hero\.webp$/);
    const attribution = getImageAttribution(seed.image);
    assert.ok(attribution, `Missing attribution for ${seed.slug}.`);
    assert.equal(attribution.entityType, seed.entityType);
    assert.equal(attribution.entitySlug, seed.slug);

    const localPath = `public${seed.image}`;
    assert.ok(existsSync(localPath), `Missing local asset ${localPath}.`);
    assert.ok(statSync(localPath).size > 0, `Empty local asset ${localPath}.`);
    const header = readFileSync(localPath).subarray(0, 12);
    assert.equal(header.subarray(0, 4).toString("ascii"), "RIFF");
    assert.equal(header.subarray(8, 12).toString("ascii"), "WEBP");
  }
});

test("manifest provenance, URLs, dates, and permitted licenses are complete", () => {
  for (const [imagePath, attribution] of imageAttributionEntries) {
    assert.ok(attribution.creator.trim(), `${imagePath} needs a creator.`);
    assert.ok(attribution.imageTitle.trim(), `${imagePath} needs an image title.`);
    assert.ok(attribution.attributionText.includes(attribution.creator));
    assert.ok(attribution.changes.trim(), `${imagePath} needs exact modifications.`);
    assert.match(attribution.retrievedAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(attribution.photographedAt.trim(), `${imagePath} needs source photo-date metadata.`);
    assert.match(attribution.sourceDimensions, /^\d+ × \d+$/);
    assert.match(attribution.outputDimensions, /^\d+ × \d+$/);
    assert.match(
      attribution.licenseName,
      /^(Public domain|CC0 1\.0|CC BY(?:-SA)? \d\.\d(?: [a-z]{2})?)/,
      `${imagePath} uses an unsupported license label.`,
    );
    assertHttpsUrl(attribution.sourcePageUrl, `${imagePath} source page`);
    assertHttpsUrl(attribution.originalAssetUrl, `${imagePath} original asset`);
    assertHttpsUrl(attribution.licenseUrl, `${imagePath} license`);
    if (attribution.originalSourceUrl) {
      assertHttpsUrl(attribution.originalSourceUrl, `${imagePath} original source`);
    }
  }
});

test("all 16 attributed heroes have concise meaningful alt text with a fallback", () => {
  for (const [imagePath, attribution] of imageAttributionEntries) {
    assert.ok(attribution.altText.trim(), `${imagePath} needs Hero alt text.`);
    assert.ok(attribution.altText.length >= 30, `${imagePath} alt text is too generic.`);
    assert.doesNotMatch(attribution.altText, /copyright|creative commons|\bCC BY\b|license/i);
    assert.equal(getHeroImageAltText(imagePath, "Fallback image description"), attribution.altText);
  }

  assert.equal(
    getHeroImageAltText("/placeholder-ship.svg", "Fallback image description"),
    "Fallback image description",
  );
});

test("production provenance matches the exact editorially approved candidates", () => {
  const research = JSON.parse(
    readFileSync("docs/research/step-8-4-1/image-candidates.json", "utf8"),
  ) as {
    candidates: Array<{
      entityType: "ship" | "museumSite";
      entitySlug: string;
      creator: string;
      imageTitle: string;
      sourcePageUrl: string;
      originalAssetUrl: string;
      licenseName: string;
      licenseUrl: string;
    }>;
  };

  assert.equal(research.candidates.length, 16);
  for (const seed of allSeeds) {
    const attribution = getImageAttribution(seed.image);
    assert.ok(attribution);
    const candidate = research.candidates.find(
      (entry) =>
        entry.entityType === seed.entityType &&
        entry.entitySlug === seed.slug,
    );
    assert.ok(candidate, `Missing approved candidate for ${attribution.entitySlug}.`);
    assert.deepEqual(
      {
        creator: attribution.creator,
        imageTitle: attribution.imageTitle,
        sourcePageUrl: attribution.sourcePageUrl,
        originalAssetUrl: attribution.originalAssetUrl,
        licenseName: attribution.licenseName,
        licenseUrl: attribution.licenseUrl,
      },
      {
        creator: candidate.creator,
        imageTitle: candidate.imageTitle,
        sourcePageUrl: candidate.sourcePageUrl,
        originalAssetUrl: candidate.originalAssetUrl,
        licenseName: candidate.licenseName,
        licenseUrl: candidate.licenseUrl,
      },
    );
  }
});

test("ShareAlike derivatives retain the source license and other licenses avoid derivative claims", () => {
  const counts = new Map<string, number>();
  for (const [, attribution] of imageAttributionEntries) {
    counts.set(attribution.licenseName, (counts.get(attribution.licenseName) ?? 0) + 1);

    if (attribution.licenseName.startsWith("CC BY-SA")) {
      assert.equal(attribution.derivativeLicenseName, attribution.licenseName);
      assert.equal(attribution.derivativeLicenseUrl, attribution.licenseUrl);
      assert.match(attribution.changes, /adapted asset is offered under CC BY-SA/);
    } else {
      assert.equal(attribution.derivativeLicenseName, undefined);
      assert.equal(attribution.derivativeLicenseUrl, undefined);
    }
  }

  assert.ok(counts.size >= 7);
  assert.ok([...counts.keys()].some((license) => license.startsWith("Public domain")));
  assert.ok([...counts.keys()].some((license) => license.startsWith("CC BY-SA")));
});

test("photo credits render a collapsed compact disclosure with required attribution", () => {
  const imagePath = "/images/ships/uss-massachusetts/hero.webp";
  const attribution = getImageAttribution(imagePath);
  assert.ok(attribution);

  const html = renderToStaticMarkup(<ImageCredit imagePath={imagePath} />);
  assert.match(html, /Photo credit/);
  assert.ok(html.includes(attribution.imageTitle));
  assert.ok(html.includes(attribution.creator));
  assert.ok(html.includes(attribution.sourcePageUrl.replaceAll("&", "&amp;")));
  assert.ok(html.includes(attribution.licenseUrl));
  assert.ok(html.includes(attribution.licenseName));
  assert.match(html, /Modified:/);
  assert.match(html, /<details/);
  assert.match(html, /<summary/);
  assert.doesNotMatch(html, /<details[^>]* open/);
  assert.doesNotMatch(html, /quality 82|1920 × 1080|Image changes and reuse details/);
  assert.doesNotMatch(html, new RegExp(attribution.changes.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(html, /max-w-\[calc\(100vw-2rem\)\]/);
  assert.match(html, /break-words/);
});

test("all image titles are visible and older-license titles retain their approved wording", () => {
  const olderLicenseTitles: Record<string, string> = {
    "/images/ships/uss-joseph-p-kennedy-jr/hero.webp": "Joseph P. Kennedy on 2 Oct 2017",
    "/images/sites/battleship-cove/hero.webp": "Battleship Cove",
    "/images/sites/portsmouth-historic-dockyard/hero.webp": "Victory Gate, HMNB Portsmouth",
    "/images/ships/aurora/hero.webp": "Navy Day, Saint Petersburg, Russia - 48513609036",
    "/images/sites/aurora-museum-ship/hero.webp": "Navy Day, Saint Petersburg, Russia - 48513613216",
    "/images/ships/hswms-smaland/hero.webp": "Smaland W Göteborg 22-07-2022 (1)",
  };

  for (const [imagePath, attribution] of imageAttributionEntries) {
    const html = renderToStaticMarkup(<ImageCredit imagePath={imagePath} />);
    assert.ok(
      html.includes(renderToStaticMarkup(<>{attribution.imageTitle}</>)),
      `${imagePath} must visibly render its title.`,
    );
    assert.ok(
      html.includes(renderToStaticMarkup(<>{attribution.creator}</>)),
      `${imagePath} must retain its creator.`,
    );
    assert.ok(html.includes(attribution.sourcePageUrl.replaceAll("&", "&amp;")));
    assert.ok(html.includes(attribution.licenseUrl));
    assert.match(html, /Photo credit/);
    assert.match(html, /Modified:/);
  }

  for (const [imagePath, approvedTitle] of Object.entries(olderLicenseTitles)) {
    const attribution = getImageAttribution(imagePath);
    assert.ok(attribution);
    assert.equal(attribution.imageTitle, approvedTitle);
    assert.ok(renderToStaticMarkup(<ImageCredit imagePath={imagePath} />).includes(approvedTitle));
  }
});

test("Ship and MuseumSite heroes position the collapsed credit at bottom-right", () => {
  const shipPage = readFileSync("app/ships/[slug]/page.tsx", "utf8");
  const sitePage = readFileSync("app/sites/[slug]/page.tsx", "utf8");

  for (const pageSource of [shipPage, sitePage]) {
    assert.match(pageSource, /ImageCredit[^\n]+bottom-4 right-4/);
    assert.doesNotMatch(pageSource, /ImageCredit[^\n]+top-6/);
  }
});

test("unknown images retain the existing no-credit fallback", () => {
  assert.equal(getImageAttribution("/placeholder-ship.svg"), null);
  assert.equal(getImageAttribution("/placeholder-site.svg"), null);
  assert.equal(renderToStaticMarkup(<ImageCredit imagePath="/placeholder-ship.svg" />), "");
});

test("wide Lionfish and Maritiman compositions retain contain rendering", () => {
  assert.equal(
    getHeroImageObjectClass("/images/ships/uss-lionfish/hero.webp"),
    "object-contain lg:object-cover",
  );
  assert.equal(
    getHeroImageObjectClass("/images/sites/maritiman/hero.webp"),
    "object-contain lg:object-cover",
  );
  assert.equal(getHeroImageObjectClass("/images/ships/mikasa/hero.webp"), "object-cover");
  assert.equal(getHeroImageObjectClass("/placeholder-ship.svg"), "object-cover");
});

test("detail heroes reserve mobile title clearance for bottom-right photo credits", () => {
  const shipPage = readFileSync("app/ships/[slug]/page.tsx", "utf8");
  const sitePage = readFileSync("app/sites/[slug]/page.tsx", "utf8");

  for (const source of [shipPage, sitePage]) {
    assert.match(source, /absolute bottom-4 right-4 z-20 sm:bottom-6 sm:right-6/);
    assert.match(source, /pb-20 pt-12/);
  }
  assert.match(shipPage, /min-h-\[360px\].*sm:min-h-\[460px\]/);
  assert.match(sitePage, /min-h-\[330px\].*sm:min-h-\[430px\]/);
});

test("Ship and MuseumSite detail heroes use attributed alt text instead of empty alt attributes", () => {
  const shipPage = readFileSync("app/ships/[slug]/page.tsx", "utf8");
  const sitePage = readFileSync("app/sites/[slug]/page.tsx", "utf8");

  assert.match(shipPage, /const shipImageAlt = getHeroImageAltText\(shipImage,/);
  assert.match(shipPage, /<Image src=\{shipImage\} alt=\{shipImageAlt\}/);
  assert.doesNotMatch(shipPage, /<Image src=\{shipImage\} alt=""/);

  assert.match(sitePage, /const siteImageAlt = getHeroImageAltText\(siteImage,/);
  assert.match(sitePage, /<Image src=\{siteImage\} alt=\{siteImageAlt\}/);
  assert.doesNotMatch(sitePage, /<Image src=\{siteImage\} alt=""/);
});

test("the catalog coverage updater is limited to hero paths and verifies isolation", () => {
  const updaterSource = readFileSync("prisma/update-catalog-hero-images.ts", "utf8");
  const packageJson = JSON.parse(readFileSync("package.json", "utf8")) as {
    scripts?: Record<string, string>;
  };

  assert.match(updaterSource, /SET "heroImageUrl" = payload\.path/);
  assert.match(updaterSource, /\(\[field\]\) => field !== "heroImageUrl"/);
  assert.match(updaterSource, /Community data changed/);
  assert.match(updaterSource, /EXPECTED_PROJECT_REF = "ddsyfvmbxowseykvyozf"/);
  assert.equal(
    packageJson.scripts?.["db:update:catalog-hero-images"],
    "node --env-file=.env --import tsx prisma/update-catalog-hero-images.ts --execute",
  );
});
