import { Prisma, type PrismaClient, ShipType } from "@prisma/client";
import { foldSearchText, getSearchQueryVariants } from "../search-normalization";
import { validateUsername } from "../identity";
import { check, dayString, fields, id, permissions, privateSettings, version, type Access, type Viewer } from "./rules";
import { categories, resolve, sources, statistics, visibleState, type Category, type State } from "./states";

// A profile read always has a named subject. Only the verified viewer can opt
// into their own private data. Preview can only reduce permissions.
export type Subject = { username: string; preview?: "public" } | { self: true };
type Page = { limit?: number; offset?: number };
export type CollectionQuery = Page & {
  category?: Category;
  scope?: "ships" | "museums" | "all";
  search?: string;
  country?: string;
  shipType?: ShipType;
  sort?: "name" | "country" | "recent" | "date";
};
export type HistoryQuery = Page & { siteId?: string; shipId?: string };

function page(q: Page) {
  const { limit = 30, offset = 0 } = q;
  check(Number.isInteger(limit) && limit >= 1 && limit <= 100 &&
    Number.isInteger(offset) && offset >= 0 && offset <= 2147483647);
  return { limit, offset };
}

type Context = { ownerId: string; access: Access; tx: Prisma.TransactionClient };
export const visibilitySelect = {
  favoritesPublic: true, wantToVisitPublic: true, visitedPublic: true,
  visitDatesPublic: true, visitHistoryPublic: true, mapPublic: true,
} as const;

export async function read<T>(db: PrismaClient, viewer: Viewer, subject: Subject,
  load: (ctx: Context) => Promise<T>) {
  const user = await viewer();
  let where: Prisma.UserProfileWhereUniqueInput;
  let preview = false;
  if ("username" in subject) {
    fields(subject, ["username", "preview"]);
    check(typeof subject.username === "string", "unavailable");
    check(subject.preview === undefined || subject.preview === "public");
    preview = subject.preview === "public";
    const parsed = validateUsername(subject.username);
    check("value" in parsed, "unavailable");
    where = { username: parsed.value };
  } else {
    fields(subject, ["self"]);
    check(subject.self === true && user?.id, "unavailable");
    where = { id: user.id };
  }

  return db.$transaction(async tx => {
    const profile = await tx.userProfile.findUnique({
      where, select: { id: true, collection: { select: { ...visibilitySelect, revision: true } } },
    });
    check(profile, "unavailable");
    const owner = !preview && profile.id === user?.id;
    const flags = profile.collection ?? privateSettings;
    const access = permissions(flags, owner);
    const result = await load({ tx, access, ownerId: profile.id });
    if (!owner) return { result };
    return {
      result, version: version(profile.id, profile.collection?.revision),
      settings: {
        favoritesPublic: flags.favoritesPublic, wantToVisitPublic: flags.wantToVisitPublic,
        visitedPublic: flags.visitedPublic, visitDatesPublic: flags.visitDatesPublic,
        visitHistoryPublic: flags.visitHistoryPublic, mapPublic: flags.mapPublic,
      },
    };
  }, { isolationLevel: "RepeatableRead", timeout: 10000 });
}

type CatalogItem = { id: string; slug: string; name: string; country: string; type?: ShipType; typeLabel?: string | null; city?: string | null; heroImageUrl?: string | null };
type Item = { entity: "ship" | "museum"; record: CatalogItem; state: State };

export function listing(items: Item[], access: Access, q: CollectionQuery) {
  fields(q, ["limit", "offset", "category", "scope", "search", "country", "shipType", "sort"]);
  const { offset, limit } = page(q);
  const { sort = "name", category, scope = "all", search = "", country } = q;
  check(category === undefined || (categories.includes(category) && access[category]), "unavailable");
  check(["all", "ships", "museums"].includes(scope));
  check(["name", "country", "recent", "date"].includes(sort));
  check(sort !== "recent" || access.owner, "unavailable");
  check(sort !== "date" || (access.dates && category === "visited"), "unavailable");
  check(typeof search === "string" && search.length <= 150);
  check(country === undefined || (typeof country === "string" && country.length <= 100));
  check(q.shipType === undefined || Object.values(ShipType).includes(q.shipType));
  const terms = getSearchQueryVariants(search).map(foldSearchText);
  const rows = items.filter(({ record, entity, state }) =>
    (!category || state[category]) && (scope === "all" || scope === (entity === "ship" ? "ships" : "museums")) &&
    (!country || record.country === country) && (!q.shipType || record.type === q.shipType) &&
    (!terms.length || terms.some(term => foldSearchText(record.name).includes(term))));
  const recent = (s: State) => category ? s.added[category] ?? 0 : Math.max(0, ...categories.map(k => s.added[k] ?? 0));
  const date = (s: State) => s.visit?.latest?.getTime() ?? Number.MIN_SAFE_INTEGER;
  rows.sort((a, b) =>
    (sort === "country" && a.record.country.localeCompare(b.record.country, "en")) ||
    (sort === "recent" && recent(b.state) - recent(a.state)) ||
    (sort === "date" && date(b.state) - date(a.state)) ||
    a.record.name.localeCompare(b.record.name, "en") || a.entity.localeCompare(b.entity) ||
    a.record.id.localeCompare(b.record.id));
  return {
    items: rows.slice(offset, offset + limit).map(({ entity, record, state }) => ({
      entity, id: record.id, slug: record.slug, name: record.name, country: record.country,
      city: record.city, image: record.heroImageUrl,
      ...(record.type && { type: record.type, typeLabel: record.typeLabel }), ...visibleState(state, access, entity === "museum"),
    })),
    total: rows.length,
  };
}

export async function catalogItems(tx: Context["tx"], states: ReturnType<typeof resolve>,
  { category, scope }: CollectionQuery = {}) {
  const select = { id: true, slug: true, name: true, country: true, heroImageUrl: true };
  const matching = (map: Map<string, State>) =>
    [...map].filter(([, state]) => !category || state[category]).map(([id]) => id);
  const shipIds = scope === "museums" ? [] : matching(states.ships);
  const siteIds = scope === "ships" ? [] : matching(states.sites);
  const ships = shipIds.length ? await tx.ship.findMany({
    where: { id: { in: shipIds } }, select: { ...select, type: true, typeLabel: true, siteId: true },
  }) : [];

  // A ship can have moved since a visit. Load current locations together
  // with the listed museums, without promoting a location to a visited site.
  const locations = new Set([...siteIds, ...ships.map(ship => ship.siteId)]);
  const sites = locations.size ? await tx.museumSite.findMany({
    where: { id: { in: [...locations] } }, select: { ...select, city: true },
  }) : [];
  const byId = new Map(sites.map(site => [site.id, site]));
  const items: Item[] = siteIds.map(id => ({
    entity: "museum", record: byId.get(id)!, state: states.sites.get(id)!,
  }));
  for (const ship of ships) {
    const site = byId.get(ship.siteId)!;
    items.push({ entity: "ship", record: { ...ship, city: site.city, country: ship.country ?? site.country },
      state: states.ships.get(ship.id)! });
  }
  return items;
}

export async function collection({ tx, ownerId, access }: Context, query: CollectionQuery) {
  const states = resolve(await sources(tx, ownerId, access));
  const items = await catalogItems(tx, states);
  const countries = new Set<string>();
  if (access.owner) {
    for (const item of items) {
      if (item.entity === "museum" && item.state.visited) countries.add(item.record.country);
    }
  }
  return {
    ...listing(items, access, query),
    stats: { ...statistics(states, access), ...(access.owner && { countries: countries.size }) },
  };
}

type EventRow = {
  total?: number;
  siteId: string; shipIds: string[]; visitedOn?: Date | null; id?: string; notes?: string | null;
};

export async function history({ tx, ownerId, access }: Context, q: HistoryQuery, mode: "detail" | "overview" | "timeline" = "detail", search = "") {
  check(access.history, "unavailable");
  fields(q, ["limit", "offset", "siteId", "shipId"]);
  const { offset, limit } = page(q);
  // Match public names only, before limiting events. A shared visit counts once
  // even when its museum and several of its ships match.
  let matches = Prisma.empty;
  if (search) {
    const terms = getSearchQueryVariants(search).map(foldSearchText);
    const select = { id: true, name: true };
    const matching = (rows: { id: string; name: string }[]) =>
      rows.filter(r => terms.some(term => foldSearchText(r.name).includes(term))).map(r => r.id);
    const sites = matching(await tx.museumSite.findMany({ select }));
    const ships = matching(await tx.ship.findMany({ select }));
    if (!sites.length && !ships.length) return { events: [], more: false, total: 0 };
    matches = Prisma.sql`AND (v."siteId" = ANY(${sites}::text[]) OR EXISTS (
      SELECT 1 FROM public."VisitShip" f WHERE f."visitId" = v.id AND f."shipId" = ANY(${ships}::text[])
    ))`;
  }
  // Equal public sort keys mean identical visible events. Never break ties with
  // an event ID, insertion time or another proxy for hidden chronology.
  const rows = await tx.$queryRaw<EventRow[]>`
    SELECT v."siteId", ARRAY(SELECT m."shipId" FROM public."VisitShip" m
      WHERE m."visitId" = v.id ORDER BY m."shipId") AS "shipIds"
      ${access.dates ? Prisma.sql`, v."visitedOn"` : Prisma.empty}
      ${access.owner && mode !== "overview" ? Prisma.sql`, v.id, v.notes` : Prisma.empty}
      ${mode === "timeline" ? Prisma.sql`, COUNT(*) OVER()::int AS total` : Prisma.empty}
    FROM public."Visit" v
      ${!access.dates ? Prisma.sql`JOIN public."MuseumSite" site ON site.id = v."siteId"` : Prisma.empty}
    WHERE v."ownerId" = ${ownerId}::uuid ${matches}
      ${q.siteId !== undefined ? Prisma.sql`AND v."siteId" = ${id(q.siteId)}` : Prisma.empty}
      ${q.shipId !== undefined ? Prisma.sql`AND EXISTS (SELECT 1 FROM public."VisitShip" f
        WHERE f."visitId" = v.id AND f."shipId" = ${id(q.shipId)})` : Prisma.empty}
    ORDER BY ${access.dates ? Prisma.sql`v."visitedOn" DESC NULLS LAST,` : Prisma.sql`lower(site.name),`}
      ${access.owner ? Prisma.sql`v."createdAt" DESC, v.id` : Prisma.sql`v."siteId", "shipIds"`}
    LIMIT ${limit + 1} OFFSET ${offset}`;
  return {
    events: rows.slice(0, limit).map(row => ({
      siteId: row.siteId, shipIds: row.shipIds,
      ...(access.dates && { visitedOn: dayString(row.visitedOn ?? null) }),
      ...(access.owner && mode !== "overview" && { visitId: row.id, notes: row.notes }),
    })),
    more: rows.length > limit,
    ...(mode === "timeline" && { total: rows[0]?.total ?? 0 }),
  };
}

// Owner only until V2.3 has its own map-sharing permission. Missing IDs have
// all three bits false. The catalog stays independent of this sparse overlay.
export async function overlay({ tx, ownerId, access }: Context) {
  check(access.owner, "unavailable");
  const states = resolve(await sources(tx, ownerId, access, true));
  const bits = { ...access, dates: false, history: false };
  const project = (map: Map<string, State>, museum: boolean) =>
    Object.fromEntries([...map].map(([key, state]) => [key, visibleState(state, bits, museum)]));
  return { sites: project(states.sites, true), ships: project(states.ships, false) };
}
