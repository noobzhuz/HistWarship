import { unstable_cache } from "next/cache";
import { NextResponse } from "next/server";

import { formatShipType, searchCatalog } from "@/lib/catalog-search";
import { prisma } from "@/lib/prisma";
import { foldSearchText } from "@/lib/search-normalization";

const MIN_QUERY_LENGTH = 2;

const formatLocation = (parts: Array<string | null>) => parts.filter(Boolean).join(", ");

const getSearchCatalog = unstable_cache(
  async () => {
    const [sites, ships] = await Promise.all([
      prisma.museumSite.findMany({
        select: {
          id: true,
          slug: true,
          name: true,
          city: true,
          region: true,
          country: true,
          summary: true,
          _count: { select: { ships: true } },
        },
      }),
      prisma.ship.findMany({
        select: {
          id: true,
          slug: true,
          name: true,
          alternateNames: true,
          shipClass: true,
          type: true,
          typeLabel: true,
          hullNumber: true,
          country: true,
          nation: true,
          summary: true,
          site: {
            select: {
              slug: true,
              name: true,
              city: true,
              region: true,
              country: true,
            },
          },
        },
      }),
    ]);

    return { sites, ships };
  },
  ["public-search-catalog-v1"],
  { revalidate: 300 },
);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";
  const kind = searchParams.get("kind");

  // The Community pickers browse one catalog at a time, without summaries or IDs.
  if (kind === "ship" || kind === "site") {
    const catalog = await getSearchCatalog();
    const offset = Math.max(0, Number.parseInt(searchParams.get("offset") ?? "", 10) || 0);
    const limit = 12;
    const key = kind === "ship" ? "ships" : "sites";
    const matches = query
      ? searchCatalog(query.slice(0, 120), {
          ships: kind === "ship" ? catalog.ships : [],
          sites: kind === "site" ? catalog.sites : [],
        }, offset + limit + 1)[key]
      : [...catalog[key]].sort((a, b) => a.name.localeCompare(b.name));

    return NextResponse.json({
      items: matches.slice(offset, offset + limit).map((item) => ({
        slug: item.slug,
        name: item.name,
        detail: "site" in item ? item.site.name : formatLocation([item.city, item.country]),
      })),
      hasMore: matches.length > offset + limit,
    });
  }

  if (foldSearchText(query).length < MIN_QUERY_LENGTH) {
    return NextResponse.json({ sites: [], ships: [], groupOrder: ["sites", "ships"] });
  }

  const results = searchCatalog(query, await getSearchCatalog());

  return NextResponse.json({
    sites: results.sites.map((site) => ({
      id: site.id,
      slug: site.slug,
      name: site.name,
      location: formatLocation([site.city, site.region, site.country]),
      summary: site.summary,
      shipCount: site._count.ships,
    })),
    ships: results.ships.map((ship) => ({
      id: ship.id,
      slug: ship.slug,
      name: ship.name,
      type: ship.typeLabel ?? formatShipType(ship.type),
      className: ship.shipClass,
      hullNumber: ship.hullNumber,
      country: ship.country ?? ship.nation,
      siteSlug: ship.site.slug,
      siteName: ship.site.name,
      siteLocation: formatLocation([ship.site.city, ship.site.region, ship.site.country]),
      summary: ship.summary,
    })),
    groupOrder: results.groupOrder,
  });
}
