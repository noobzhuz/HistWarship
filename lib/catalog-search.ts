import type { ShipType } from "@prisma/client";

import { foldSearchText, getSearchQueryVariants } from "@/lib/search-normalization";

export const SEARCH_RESULT_LIMIT = 8;

export type SearchableSite = {
  id: string;
  slug: string;
  name: string;
  city: string | null;
  region: string | null;
  country: string;
  summary: string;
  _count: { ships: number };
};

export type SearchableShip = {
  id: string;
  slug: string;
  name: string;
  alternateNames: string[];
  shipClass: string | null;
  type: ShipType;
  typeLabel: string | null;
  hullNumber: string | null;
  country: string | null;
  nation: string | null;
  summary: string;
  site: {
    slug: string;
    name: string;
    city: string | null;
    region: string | null;
    country: string;
  };
};

const formatShipType = (type: ShipType) =>
  type.toLowerCase().replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());

const normalizeHullNumber = (value: string) => foldSearchText(value).replace(/[^a-z0-9]/g, "");

const includesQuery = (value: string | null | undefined, queries: string[]) =>
  value ? queries.some((query) => foldSearchText(value).includes(query)) : false;

const getNameRank = (name: string, queries: string[]) => {
  const normalizedName = foldSearchText(name);

  return Math.min(...queries.map((query) => {
    if (normalizedName === query) return 0;
    if (normalizedName.startsWith(query)) return 2;
    if (normalizedName.includes(query)) return 3;
    return Number.POSITIVE_INFINITY;
  }));
};

const compareRankedNames = <T extends { name: string }>(
  left: T,
  right: T,
  getRank: (item: T) => number,
) => getRank(left) - getRank(right) || left.name.localeCompare(right.name);

export function searchCatalog(
  query: string,
  catalog: { sites: SearchableSite[]; ships: SearchableShip[] },
  limit = SEARCH_RESULT_LIMIT,
) {
  const normalizedQueries = [...new Set(
    getSearchQueryVariants(query).map(foldSearchText).filter(Boolean),
  )];
  const normalizedHullQuery = normalizeHullNumber(query);

  const getSiteRank = (site: SearchableSite) => {
    const nameRank = getNameRank(site.name, normalizedQueries);
    if (Number.isFinite(nameRank)) return nameRank;
    if ([site.city, site.region, site.country].some((value) => includesQuery(value, normalizedQueries))) return 6;
    return Number.POSITIVE_INFINITY;
  };

  const getShipRank = (ship: SearchableShip) => {
    const nameRank = getNameRank(ship.name, normalizedQueries);
    if (nameRank === 0) return nameRank;
    if (normalizedHullQuery && ship.hullNumber && normalizeHullNumber(ship.hullNumber) === normalizedHullQuery) return 1;
    if (Number.isFinite(nameRank)) return nameRank;

    const matchesIdentity = ship.alternateNames.some((name) => includesQuery(name, normalizedQueries))
      || Boolean(normalizedHullQuery && ship.hullNumber && normalizeHullNumber(ship.hullNumber).includes(normalizedHullQuery))
      || includesQuery(ship.shipClass, normalizedQueries)
      || includesQuery(ship.typeLabel ?? formatShipType(ship.type), normalizedQueries);
    if (matchesIdentity) return 4;
    if (includesQuery(ship.site.name, normalizedQueries)) return 5;
    if ([ship.country, ship.nation, ship.site.city, ship.site.region, ship.site.country]
      .some((value) => includesQuery(value, normalizedQueries))) return 6;
    return Number.POSITIVE_INFINITY;
  };

  const sites = catalog.sites
    .filter((site) => Number.isFinite(getSiteRank(site)))
    .sort((left, right) => compareRankedNames(left, right, getSiteRank))
    .slice(0, limit);
  const ships = catalog.ships
    .filter((ship) => Number.isFinite(getShipRank(ship)))
    .sort((left, right) => compareRankedNames(left, right, getShipRank))
    .slice(0, limit);
  const bestSiteRank = sites[0] ? getSiteRank(sites[0]) : Number.POSITIVE_INFINITY;
  const bestShipRank = ships[0] ? getShipRank(ships[0]) : Number.POSITIVE_INFINITY;

  return {
    sites,
    ships,
    groupOrder: bestShipRank < bestSiteRank ? ["ships", "sites"] : ["sites", "ships"],
  };
}

export { formatShipType };
