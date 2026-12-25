import type { PrismaClient } from "@prisma/client";
import { catalogItems, type collection, history, listing, visibilitySelect } from "./read";
import { version, permissions, privateSettings, type Access, type Settings } from "./rules";
import { type Category, categories, type MapMarks, museumMarks, resolve, sources, statistics } from "./states";

type Query = Record<string, string | string[] | undefined>;
const limit = 24;

export function collectionFilters(query: Query, access: Access) {
  const allowed = categories.filter(key => access[key]);
  const category = query.category === undefined ? allowed[0] : allowed.find(key => key === query.category);
  const scope = query.scope ?? "all";
  const search = query.q ?? "";
  const sort = query.sort ?? (access.owner ? "recent" : "name");
  const page = query.page ?? "1";
  if (!category || (scope !== "all" && scope !== "ships" && scope !== "museums") ||
    typeof search !== "string" || search.length > 150 ||
    (sort !== "name" && sort !== "country" && !(sort === "recent" && access.owner) &&
      !(sort === "date" && category === "visited" && access.dates)) ||
    typeof page !== "string" || !/^[1-9]\d{0,6}$/.test(page)) return null;
  return { category, scope, sort, search: search.trim(), limit, offset: (Number(page) - 1) * limit } as const;
}

type Context = Parameters<typeof collection>[0];

async function recentVisits(ctx: Context) {
  if (!ctx.access.dates || !ctx.access.history) return [];
  const { events } = await history(ctx, { limit: 3 }, "overview");
  if (!events.length) return [];
  const select = { id: true, name: true, slug: true };
  const sites = await ctx.tx.museumSite.findMany({ select, where: { id: { in: events.map(e => e.siteId) } } });
  const ids = events.flatMap(e => e.shipIds);
  const ships = ids.length ? await ctx.tx.ship.findMany({ select, where: { id: { in: ids } } }) : [];
  const byId = new Map(ships.map(ship => [ship.id, ship]));
  return events.map(event => ({
    day: event.visitedOn, site: sites.find(site => site.id === event.siteId)!,
    ships: event.shipIds.map(id => byId.get(id)!),
  }));
}

const timelineLimit = 12;

async function timeline(ctx: Context, filters: NonNullable<ReturnType<typeof collectionFilters>>) {
  const { tx, ownerId, access } = ctx;
  const page = filters.offset / filters.limit + 1;
  const offset = (page - 1) * timelineLimit;
  const result = await history(ctx, { limit: timelineLimit, offset }, "timeline", filters.search);
  const { events, more, total } = result;
  const identity = { id: true, name: true };
  const sites = events.length ? await tx.museumSite.findMany({
    where: { id: { in: events.map(e => e.siteId) } },
    select: { ...identity, slug: true, city: true, country: true, heroImageUrl: true,
      ships: access.owner && { select: identity, orderBy: { name: "asc" } } },
  }) : [];
  const ids = events.flatMap(e => e.shipIds);
  const ships = ids.length ? await tx.ship.findMany({
    where: { id: { in: ids } }, select: { ...identity, slug: true },
  }) : [];
  const byId = new Map(ships.map(s => [s.id, s]));
  const revision = access.owner && events.length ? await tx.personalCollection.findUniqueOrThrow({
    where: { ownerId }, select: { revision: true },
  }) : null;

  return {
    dates: access.dates, search: filters.search, page, more, total: total ?? 0,
    events: events.map(event => {
      const site = sites.find(s => s.id === event.siteId)!;
      const members = event.shipIds.map(id => byId.get(id)!);
      return {
        site: { slug: site.slug, name: site.name, city: site.city, country: site.country, image: site.heroImageUrl },
        ships: members.map(({ slug, name }) => ({ slug, name })),
        ...(access.dates && { day: event.visitedOn }),
        ...(revision && {
          editor: {
            version: version(ownerId, revision.revision), account: version(ownerId),
            entry: { visitId: event.visitId!, siteId: site.id, visitedOn: event.visitedOn ?? null,
              shipIds: event.shipIds, notes: event.notes ?? null },
            site: { id: site.id, name: site.name, ships: site.ships },
            moved: members.filter(s => !site.ships.some(current => current.id === s.id)),
          },
        }),
      };
    }),
  };
}

export async function profileCollection(db: PrismaClient, ownerId: string, owner: boolean,
  settings: Settings | null, tab: string, query: Query): Promise<Personal | null> {
  if (tab !== "overview" && tab !== "collection" && (tab !== "map" || owner)) {
    const access = permissions(settings ?? privateSettings, owner);
    return { visible: categories.filter(key => access[key]), mapVisible: owner || !!settings?.mapPublic };
  }
  // Profile loading already resolved the immutable username and verified viewer.
  // Read visitor permissions in the same snapshot as all dependent rows.
  return db.$transaction(async tx => {
    const flags = owner ? null : await tx.personalCollection.findUnique({
      where: { ownerId }, select: visibilitySelect,
    });
    const access = permissions(flags ?? privateSettings, owner);
    const visible = categories.filter(key => access[key]);
    const navigation = { visible, mapVisible: owner || !!flags?.mapPublic };
    if (tab === "map") {
      if (!navigation.mapVisible) return null;
      return { ...navigation, publicMarks: await museumMarks(tx, ownerId, access) };
    }
    if (!visible.length) return tab === "collection" ? null : navigation;
    const ctx = { tx, ownerId, access };
    if (tab === "collection") {
      const filters = collectionFilters(query, ctx.access);
      if (!filters) return null;
      if (query.view === "timeline") {
        if (filters.category !== "visited" || !access.history || query.sort !== undefined || filters.scope !== "all") return null;
        const page = await timeline(ctx, filters);
        return { ...navigation, timeline: page, ...(owner && { snapshot: page.events[0]?.editor?.version }) };
      }
      if (query.view !== undefined && query.view !== "collection") return null;
      const data = await sources(tx, ownerId, access);
      const records = await catalogItems(tx, resolve(data), filters);
      const { items, total } = listing(records, access, filters);
      return { ...navigation, ...(owner && { snapshot: version(ownerId, data.revision) }),
        grid: { items, total, filters, history: access.history, dates: ctx.access.dates } };
    }
    const data = await sources(tx, ownerId, access, true);
    const stats = statistics(resolve(data), access);
    const recent = stats.visited?.museums ? await recentVisits(ctx) : [];
    return { ...navigation, ...(owner && { snapshot: version(ownerId, data.revision) }),
      overview: { favorite: stats.favorite, want: stats.want, visited: stats.visited, recent } };
  }, { isolationLevel: "RepeatableRead", timeout: 10000 });
}

export type Personal = {
  mapVisible: boolean;
  publicMarks?: MapMarks;
  visible: Category[];
  snapshot?: string;
  timeline?: Awaited<ReturnType<typeof timeline>>;
  grid?: Pick<Awaited<ReturnType<typeof collection>>, "items" | "total"> & {
    filters: NonNullable<ReturnType<typeof collectionFilters>>;
    dates: boolean;
    history: boolean;
  };
  overview?: Pick<ReturnType<typeof statistics>, Category> & {
    recent: Awaited<ReturnType<typeof recentVisits>>;
  };
};
