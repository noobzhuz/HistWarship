import { getViewer } from "@/lib/auth";
import { popupState } from "@/lib/collections/popup";
import { prisma } from "@/lib/prisma";
import { changeCollection, getVisitHistory } from "@/lib/collections";
import { CollectionError, check, id, version } from "@/lib/collections/rules";

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

// Read the revision and all three states in one snapshot, even for an empty collection.
async function detail(owner: string, site: string, ship: string | null) {
  const [row] = await prisma.$queryRaw<{
    revision: string | null; favorite: boolean; want: boolean; visits: number;
  }[]>`
    WITH intents AS (
      SELECT i.kind FROM public."ShipIntent" i JOIN public."Ship" s ON i."shipId"=s.id
      WHERE i."ownerId"=${owner}::uuid AND s."siteId"=${site}
        AND (${ship}::text IS NULL OR s.id=${ship})
      UNION ALL
      SELECT kind FROM public."SiteIntent" WHERE "ownerId"=${owner}::uuid AND "siteId"=${site}
        AND ${ship}::text IS NULL
    )
    SELECT (SELECT revision FROM public."PersonalCollection" WHERE "ownerId"=${owner}::uuid) AS revision,
      EXISTS(SELECT FROM intents WHERE kind='FAVORITE') AS favorite,
      EXISTS(SELECT FROM intents WHERE kind='WANT_TO_VISIT') AS want,
      (SELECT count(*)::int FROM public."Visit" v WHERE v."ownerId"=${owner}::uuid AND
        CASE WHEN ${ship}::text IS NULL THEN v."siteId"=${site}
        ELSE EXISTS(SELECT FROM public."VisitShip" m WHERE m."visitId"=v.id AND m."shipId"=${ship}) END) AS visits`;
  return { favorite: row.favorite, want: row.want, visits: row.visits, version: version(owner, row.revision ?? undefined) };
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== process.env.NEXT_PUBLIC_SITE_URL ||
    request.headers.get("content-type") !== "application/json") return reply({}, 403);
  if (Number(request.headers.get("content-length")) > 65536) return reply({}, 413);
  try {
    const viewer = await getViewer();
    if (!viewer) return reply({}, 401);
    const body = await request.json();
    if (body.account !== version(viewer.id)) return reply({}, 401);
    const siteId = id(body.siteId);
    const shipId = body.shipId === undefined ? null : id(body.shipId);
    if (body.history) {
      const { result, version: current } = await getVisitHistory({ self: true }, {
        ...(shipId ? { shipId } : { siteId }), offset: body.offset, limit: 10,
      });
      const sites = await prisma.museumSite.findMany({
        where: { id: { in: result.events.map(e => e.siteId) } },
        select: { id: true, name: true, ships: { select: { id: true, name: true }, orderBy: { name: "asc" } } },
      });
      const missing = result.events.flatMap(e => e.shipIds).filter(key => !sites.some(s => s.ships.some(x => x.id === key)));
      const moved = missing.length ? await prisma.ship.findMany({
        where: { id: { in: missing } }, select: { id: true, name: true },
      }) : [];
      return reply({ ...result, sites, moved, version: current });
    }
    if (body.command) {
      check(body.command.type !== "privacy");
      const result = await changeCollection(body.version, body.command);
      if (result.status === "choose" || result.status === "review") {
        const keys = result.status === "choose" ? result.candidates.flatMap(v => v.shipIds) : result.proposed.shipIds;
        const labels = keys.length ? await prisma.ship.findMany({
          where: { id: { in: [...new Set(keys)] } }, select: { id: true, name: true },
        }) : [];
        return reply({ ...result, labels });
      }
      if (result.status !== "saved") return reply(result);
    }
    if (body.popup === true) {
      return reply({ status: "state", popup: await popupState(prisma, viewer.id, siteId) });
    }
    return reply({ status: "state", state: await detail(viewer.id, siteId, shipId) });
  } catch (error) {
    if (error instanceof CollectionError) return reply({ code: error.code }, error.code === "stale" ? 409 : 400);
    return reply({}, 500);
  }
}
