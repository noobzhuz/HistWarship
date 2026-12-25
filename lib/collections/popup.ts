import type { IntentKind, Prisma } from "@prisma/client";
import { version } from "./rules";
import { resolve, type Sources, type State } from "./states";

export type ActionState = { favorite: boolean; want: boolean; visits: number };
export type PopupState = {
  version: string;
  museum: ActionState;
  ships: Record<string, ActionState>;
};

export function actionState(state?: State): ActionState {
  return { favorite: !!state?.favorite, want: !!state?.want, visits: state?.visit?.count ?? 0 };
}

// One statement gives every row in the popup the same observed revision.
// A ship's own history follows it, but museum totals count only events there.
export async function popupState(tx: Prisma.TransactionClient, owner: string, siteId: string): Promise<PopupState> {
  const rows = await tx.$queryRaw<{
    revision: string | null; shipId: string | null; kind: IntentKind | null; visits: number;
  }[]>`
    WITH fleet AS (SELECT id FROM public."Ship" WHERE "siteId" = ${siteId}),
    facts AS (
      SELECT NULL::text AS "shipId", kind, 0 AS visits
        FROM public."SiteIntent" WHERE "ownerId" = ${owner}::uuid AND "siteId" = ${siteId}
      UNION ALL
      SELECT i."shipId", i.kind, 0 FROM public."ShipIntent" i
        JOIN fleet f ON f.id = i."shipId" WHERE i."ownerId" = ${owner}::uuid
      UNION ALL
      SELECT NULL, NULL, count(*)::int FROM public."Visit"
        WHERE "ownerId" = ${owner}::uuid AND "siteId" = ${siteId}
      UNION ALL
      SELECT m."shipId", NULL, count(*)::int FROM public."VisitShip" m
        JOIN fleet f ON f.id = m."shipId" JOIN public."Visit" v ON v.id = m."visitId"
        WHERE v."ownerId" = ${owner}::uuid GROUP BY m."shipId"
    )
    SELECT facts.*, (SELECT revision FROM public."PersonalCollection"
      WHERE "ownerId" = ${owner}::uuid) AS revision FROM facts`;
  const data: Sources = { sites: [], ships: [], siteVisits: [], shipVisits: [] };
  for (const { kind, shipId, visits } of rows) {
    if (kind) {
      if (shipId) data.ships.push({ shipId, siteId, kind });
      else data.sites.push({ siteId, kind });
    } else if (visits) {
      if (shipId) data.shipVisits.push({ id: shipId, count: visits });
      else data.siteVisits.push({ id: siteId, count: visits });
    }
  }
  const { sites, ships } = resolve(data);
  return {
    version: version(owner, rows[0].revision ?? undefined),
    museum: actionState(sites.get(siteId)),
    ships: Object.fromEntries([...ships].map(([id, state]) => [id, actionState(state)])),
  };
}
