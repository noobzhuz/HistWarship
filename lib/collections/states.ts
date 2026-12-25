import { Prisma, type IntentKind } from "@prisma/client";
import { dayString, type Access } from "./rules";

export type VisitTotal = { id: string; count?: number; latest?: Date | null; hasUndated?: boolean; addedAt?: Date };
type Mark = { kind: IntentKind; siteId: string; addedAt?: Date };
type ShipMark = Mark & { shipId: string };
export type Sources = {
  ships: ShipMark[];
  revision?: string;
  sites: Mark[];
  shipVisits: VisitTotal[];
  siteVisits: VisitTotal[];
};

export async function sources(tx: Prisma.TransactionClient, ownerId: string, access: Access,
  overlay = false): Promise<Sources> {
  const kinds: IntentKind[] = [];
  if (access.favorite) kinds.push("FAVORITE");
  if (access.want) kinds.push("WANT_TO_VISIT");
  const where = { ownerId, kind: { in: kinds } };
  const addedAt = access.owner && !overlay;
  const sites = kinds.length ? await tx.siteIntent.findMany({
    where, select: { siteId: true, kind: true, addedAt }, orderBy: { siteId: "asc" },
  }) : [];
  // Include one owner revision in this snapshot even after the last mark
  // is removed. No separate round trip or revision column for visitors.
  type Revision = { shipId: null; revision: string };
  const rows = kinds.length ? await tx.$queryRaw<(ShipMark | Revision)[]>`
    SELECT i."shipId", s."siteId", i.kind ${addedAt ? Prisma.sql`, i."addedAt"` : Prisma.empty}
      ${access.owner ? Prisma.sql`, NULL::uuid AS revision` : Prisma.empty}
    FROM public."ShipIntent" i JOIN public."Ship" s ON s.id = i."shipId"
    WHERE i."ownerId" = ${ownerId}::uuid
      AND i.kind IN (${Prisma.join(kinds.map(k => Prisma.sql`${k}::public."IntentKind"`))})
    ${access.owner ? Prisma.sql`
      UNION ALL SELECT NULL, NULL, NULL ${addedAt ? Prisma.sql`, NULL` : Prisma.empty}, revision
      FROM public."PersonalCollection" WHERE "ownerId" = ${ownerId}::uuid` : Prisma.empty}` : [];
  const ships = rows.filter(row => row.shipId !== null);
  const revision = rows.find(row => row.shipId === null)?.revision;
  if (!access.visited) return { ships, sites, shipVisits: [], siteVisits: [] };

  // Project each measure only when it is visible. Keep museum-only visits and
  // avoid multiplying museum counts by the number of ships in the event.
  const counts = !overlay && access.history ? Prisma.sql`, COUNT(*)::int AS count` : Prisma.empty;
  const latest = !overlay && access.dates ? Prisma.sql`, MAX(v."visitedOn") AS latest` : Prisma.empty;
  // An undated visit alongside a known day reveals a repeat visit.
  const undated = !overlay && access.dates && access.history
    ? Prisma.sql`, BOOL_OR(v."visitedOn" IS NULL) AS "hasUndated"` : Prisma.empty;
  const siteVisits = await tx.$queryRaw<VisitTotal[]>`
    SELECT v."siteId" AS id ${counts} ${latest} ${undated}
      ${addedAt ? Prisma.sql`, MAX(v."createdAt") AS "addedAt"` : Prisma.empty}
    FROM public."Visit" v WHERE v."ownerId" = ${ownerId}::uuid GROUP BY v."siteId"`;
  const shipVisits = await tx.$queryRaw<VisitTotal[]>`
    SELECT m."shipId" AS id ${counts} ${latest} ${undated}
      ${addedAt ? Prisma.sql`, MAX(m."addedAt") AS "addedAt"` : Prisma.empty}
    FROM public."Visit" v JOIN public."VisitShip" m ON m."visitId" = v.id
    WHERE v."ownerId" = ${ownerId}::uuid GROUP BY m."shipId"`;
  return { ships, sites, shipVisits, siteVisits, revision };
}

export const categories = ["favorite", "want", "visited"] as const;
export type Category = typeof categories[number];
export type State = Partial<Record<Category, true>> & {
  added: Partial<Record<Category, number>>;
  direct: Set<IntentKind>;
  derived: Set<IntentKind>;
  visit?: VisitTotal;
};

function entry(map: Map<string, State>, key: string) {
  let item = map.get(key);
  if (!item) {
    item = { added: {}, direct: new Set(), derived: new Set() };
    map.set(key, item);
  }
  return item;
}

function mark(state: State, row: Mark, derived = false) {
  const key = row.kind === "FAVORITE" ? "favorite" : "want";
  state[key] = true;
  (derived ? state.derived : state.direct).add(row.kind);
  if (row.addedAt) state.added[key] = Math.max(state.added[key] ?? 0, row.addedAt.getTime());
}

export function resolve(data: Sources) {
  const ships = new Map<string, State>();
  const sites = new Map<string, State>();
  for (const row of data.sites) mark(entry(sites, row.siteId), row);
  for (const row of data.ships) {
    mark(entry(ships, row.shipId), row);
    mark(entry(sites, row.siteId), row, true);
  }
  function visits(map: Map<string, State>, rows: VisitTotal[]) {
    for (const visit of rows) {
      const state = entry(map, visit.id);
      state.visited = true;
      state.visit = visit;
      state.added.visited = visit.addedAt?.getTime();
    }
  }
  visits(ships, data.shipVisits);
  visits(sites, data.siteVisits);
  return { ships, sites };
}

export type MuseumMarks = Partial<Record<Category, true>>;
export type MapMarks = Record<string, MuseumMarks>;

// UNION folds repeated visits and identical intentions
// into at most three rows per museum in one snapshot. Provenance is unnecessary
// here, so send both intention sources through the same museum resolver.
export async function museumMarks(tx: Prisma.TransactionClient, ownerId: string,
  access: Pick<Access, Category>): Promise<MapMarks> {
  const queries: Prisma.Sql[] = [];
  if (access.favorite || access.want) {
    const kind = access.favorite && access.want ? Prisma.empty :
      Prisma.sql`AND kind = ${access.favorite ? "FAVORITE" : "WANT_TO_VISIT"}::public."IntentKind"`;
    queries.push(
      Prisma.sql`SELECT "siteId", kind FROM public."SiteIntent" WHERE "ownerId" = ${ownerId}::uuid ${kind}`,
      Prisma.sql`SELECT s."siteId", i.kind FROM public."ShipIntent" i
        JOIN public."Ship" s ON s.id = i."shipId" WHERE i."ownerId" = ${ownerId}::uuid ${kind}`,
    );
  }
  if (access.visited) queries.push(Prisma.sql`SELECT DISTINCT "siteId", NULL::public."IntentKind" AS kind
    FROM public."Visit" WHERE "ownerId" = ${ownerId}::uuid`);
  if (!queries.length) return {};
  const rows = await tx.$queryRaw<{ siteId: string; kind: IntentKind | null }[]>(Prisma.join(queries, " UNION "));
  const sites: Mark[] = [];
  const siteVisits: VisitTotal[] = [];
  for (const { siteId, kind } of rows) {
    if (kind === null) siteVisits.push({ id: siteId });
    else sites.push({ siteId, kind });
  }
  const states = resolve({ sites, siteVisits, ships: [], shipVisits: [] });
  return Object.fromEntries([...states.sites].map(([id, { favorite, want, visited }]) =>
    [id, { ...(favorite && { favorite }), ...(want && { want }), ...(visited && { visited }) }]));
}

export function visibleState(state: State | undefined, access: Access, museum: boolean) {
  return {
    ...(access.favorite && { favorite: !!state?.favorite }),
    ...(access.want && { want: !!state?.want }),
    ...(access.visited && { visited: !!state?.visited }),
    ...(access.owner && museum && {
      direct: [...(state?.direct ?? [])].sort(), derived: [...(state?.derived ?? [])].sort(),
    }),
    ...(access.dates && state?.visit?.latest && { latest: dayString(state.visit.latest) }),
    ...(access.dates && access.history && state?.visit?.hasUndated && { hasUndated: true }),
    ...(access.history && state?.visit?.count !== undefined && { visits: state.visit.count }),
  };
}

export function statistics(states: ReturnType<typeof resolve>, access: Access) {
  const ships = [...states.ships.values()];
  const museums = [...states.sites.values()];
  const unique = (key: Category) => ({
    ships: ships.filter(s => s[key]).length, museums: museums.filter(s => s[key]).length,
  });
  const total = (items: State[]) => items.reduce((sum, item) => sum + (item.visit?.count ?? 0), 0);
  return {
    ...(access.favorite && { favorite: unique("favorite") }),
    ...(access.want && { want: unique("want") }),
    ...(access.visited && { visited: unique("visited") }),
    ...(access.history && {
      events: total(museums), museumVisits: total(museums), shipVisits: total(ships),
    }),
  };
}
