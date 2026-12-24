import { randomUUID } from "node:crypto";
import { Prisma, type IntentKind, type PrismaClient } from "@prisma/client";
import { check, CollectionError, fields, id, ids, kind, settings, version, type Settings } from "./rules";
import { changeVisit, type VisitCommand } from "./visits";

type IntentCommand =
  | { type: "intent"; kind: IntentKind; siteId: string; shipId?: string; enabled: boolean }
  | { type: "clearSite"; kind: IntentKind; siteId: string;
      confirm?: { siteId: string; kind: IntentKind; direct: boolean; shipIds: string[] } };
export type Command = IntentCommand | VisitCommand | { type: "privacy"; settings: Settings };

async function changeIntent(tx: Prisma.TransactionClient, ownerId: string, cmd: IntentCommand) {
  const siteId = id(cmd.siteId);
  const key = { ownerId, kind: kind(cmd.kind) };
  const site = { ...key, siteId };
  if (cmd.type === "intent") {
    fields(cmd, ["type", "siteId", "shipId", "kind", "enabled"]);
    check(typeof cmd.enabled === "boolean");
    if (cmd.shipId !== undefined) {
      const shipId = id(cmd.shipId);
      const [ship] = await tx.$queryRaw<{ siteId: string }[]>`
        SELECT "siteId" FROM public."Ship" WHERE id = ${shipId} FOR SHARE`;
      check(ship?.siteId === siteId, "stale");
      const data = { ...key, shipId };
      if (cmd.enabled) await tx.shipIntent.createMany({ data, skipDuplicates: true });
      else await tx.shipIntent.deleteMany({ where: data });
    } else if (cmd.enabled) {
      await tx.siteIntent.createMany({ data: site, skipDuplicates: true });
    } else {
      // An explicit-only removal never clears contributing ships.
      await tx.siteIntent.deleteMany({ where: site });
    }
  } else {
    fields(cmd, ["type", "siteId", "kind", "confirm"]);
    // Lock all contributors of this kind before filtering. A move can change the
    // set without changing the owner's revision, including a same-size swap.
    const ships = await tx.$queryRaw<{ id: string; siteId: string }[]>`
      SELECT s.id, s."siteId" FROM public."Ship" s
      JOIN public."ShipIntent" i ON i."shipId" = s.id
      WHERE i."ownerId" = ${ownerId}::uuid AND i.kind = ${key.kind}::public."IntentKind"
      ORDER BY s.id FOR SHARE OF s`;
    const shipIds = ships.filter(s => s.siteId === siteId).map(s => s.id).sort();
    const direct = !!await tx.siteIntent.findUnique({
      where: { ownerId_kind_siteId: site }, select: { siteId: true },
    });
    if (shipIds.length && cmd.confirm === undefined) {
      return { status: "confirmCascade" as const, impact: { siteId, kind: cmd.kind, direct, shipIds } };
    }
    if (cmd.confirm !== undefined) {
      fields(cmd.confirm, ["siteId", "kind", "direct", "shipIds"]);
      check(cmd.confirm.siteId === siteId && cmd.confirm.kind === cmd.kind, "stale");
      const confirmed = ids(cmd.confirm.shipIds);
      check(direct === cmd.confirm.direct && confirmed.length === shipIds.length &&
        confirmed.every((ship, index) => ship === shipIds[index]), "stale");
    }
    if (shipIds.length) await tx.shipIntent.deleteMany({ where: { ...key, shipId: { in: shipIds } } });
    if (direct) await tx.siteIntent.deleteMany({ where: site });
  }
  return { status: "saved" as const };
}

async function apply(tx: Prisma.TransactionClient, ownerId: string, cmd: Command) {
  switch (cmd.type) {
    case "intent":
    case "clearSite":
      return changeIntent(tx, ownerId, cmd);
    case "visit":
    case "edit":
    case "delete":
      return changeVisit(tx, ownerId, cmd);
    case "privacy":
      fields(cmd, ["type", "settings"]);
      await tx.personalCollection.update({ where: { ownerId }, data: settings(cmd.settings) });
      return { status: "saved" as const };
    default:
      throw new CollectionError("invalid");
  }
}

// A prompt must roll back even the tentative first collection or revision change.
class Prompt extends Error {
  constructor(readonly result: Exclude<Awaited<ReturnType<typeof apply>>, { status: "saved" }>) {
    super("Review required");
  }
}

export async function submit(db: PrismaClient, authenticate: () => Promise<{ id: string }>,
  expected: string, command: Command) {
  const { id: ownerId } = await authenticate();
  check(typeof ownerId === "string" && ownerId && typeof expected === "string", "unavailable");
  check(command && typeof command === "object");
  for (let attempt = 0; ; attempt++) {
    try {
      return await db.$transaction(async tx => {
        const profile = await tx.userProfile.findUnique({
          where: { id: ownerId }, select: { collection: { select: { revision: true } } },
        });
        check(profile, "unavailable");
        const current = profile.collection?.revision;
        check(expected === version(ownerId, current), "stale");
        const revision = randomUUID();
        // Conditional UPDATE takes the owner row lock. Concurrent writers must
        // still match the old revision after waiting, or lose the insert race.
        const claim = current
          ? await tx.personalCollection.updateMany({ where: { ownerId, revision: current }, data: { revision } })
          : await tx.personalCollection.createMany({ data: { ownerId, revision }, skipDuplicates: true });
        check(claim.count === 1, "stale");
        const result = await apply(tx, ownerId, command);
        if (result.status !== "saved") throw new Prompt(result);
        return { ...result, version: version(ownerId, revision) };
      }, { isolationLevel: "ReadCommitted", timeout: 10000 });
    } catch (error) {
      if (error instanceof Prompt) return { ...error.result, version: expected };
      if (error instanceof CollectionError) throw error;
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2034" && attempt < 2) continue;
        if (["P2003", "P2004", "P2025"].includes(error.code)) throw new CollectionError("unavailable");
      }
      // Do not expose Prisma errors containing owner IDs, parameters or private input.
      throw new CollectionError("unavailable");
    }
  }
}
