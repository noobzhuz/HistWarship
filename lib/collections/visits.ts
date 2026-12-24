import type { Prisma } from "@prisma/client";
import { calendarDay, check, combinedNotes, dayString, fields, id, ids, note } from "./rules";

type Draft = {
  shipIds?: string[];
  visitedOn?: string | null;
  notes?: string | null;
  decision?: { mode: "separate" } | { mode: "merge"; targetId: string; resolvedNotes?: string | null };
  confirm?: true;
};
export type VisitCommand =
  | ({ type: "visit" } & ({ siteId: string; shipId?: string } | { siteId?: string; shipId: string }) & Draft)
  | ({ type: "edit"; visitId: string } & Draft)
  | { type: "delete"; visitId: string; confirm?: true };

const selectVisit = {
  id: true, siteId: true, visitedOn: true, notes: true,
  ships: { select: { shipId: true }, orderBy: { shipId: "asc" } },
} as const;
type Saved = Prisma.VisitGetPayload<{ select: typeof selectVisit }>;

function describe(v: Saved) {
  return {
    visitId: v.id, siteId: v.siteId, visitedOn: dayString(v.visitedOn),
    notes: v.notes, shipIds: v.ships.map(s => s.shipId),
  };
}

export function planVisit(cmd: Exclude<VisitCommand, { type: "delete" }>, siteId: string,
  source: Saved | null, matches: Saved[]) {
  const original = source && describe(source);
  const shipIds = ids(cmd.shipIds === undefined ? original?.shipIds ?? [] : cmd.shipIds);
  if (cmd.type === "visit" && cmd.shipId !== undefined) shipIds.push(id(cmd.shipId));
  const incoming = {
    siteId,
    visitedOn: cmd.visitedOn === undefined ? original?.visitedOn ?? null : cmd.visitedOn,
    notes: cmd.notes === undefined ? original?.notes ?? null : note(cmd.notes),
    shipIds: ids(shipIds),
  };
  const decision = cmd.decision;
  check(decision === undefined || (decision && typeof decision === "object"));
  if (matches.length && decision === undefined) {
    return {
      status: "choose" as const, defaultMode: "merge" as const,
      selected: matches.length === 1 ? matches[0].id : null,
      candidates: matches.map(describe), incoming,
    };
  }
  let target = source;
  const merging = decision?.mode === "merge";
  if (decision !== undefined) {
    check(matches.length && (merging || decision.mode === "separate"), "stale");
    fields(decision, merging ? ["mode", "targetId", "resolvedNotes"] : ["mode"]);
  }
  if (merging) {
    target = matches.find(v => v.id === id(decision.targetId)) ?? null;
    check(target, "unavailable");
    incoming.shipIds = ids([...incoming.shipIds, ...target.ships.map(s => s.shipId)]);
    incoming.notes = decision.resolvedNotes === undefined
      ? combinedNotes(target.notes, incoming.notes) : note(decision.resolvedNotes);
  }
  const removed = original?.shipIds.filter(ship => !incoming.shipIds.includes(ship)) ?? [];
  const overflow = Array.from(incoming.notes ?? "").length > 2000;
  if (overflow || (!cmd.confirm && (merging || removed.length || (original?.notes && original.notes !== incoming.notes)))) {
    return {
      status: "review" as const, original, target: merging && target ? describe(target) : null,
      proposed: incoming, removed, retireSource: !!source && merging, overflow,
    };
  }
  const previous = new Set(target?.ships.map(s => s.shipId));
  return {
    status: "ready" as const, targetId: target?.id, retire: merging ? source?.id : undefined,
    ...incoming, additions: incoming.shipIds.filter(ship => !previous.has(ship)),
    removals: [...previous].filter(ship => !incoming.shipIds.includes(ship)),
  };
}

export async function changeVisit(tx: Prisma.TransactionClient, ownerId: string, cmd: VisitCommand) {
  const draft = ["shipIds", "visitedOn", "notes", "decision"];
  fields(cmd, ["type", "confirm", ...(cmd.type === "visit" ? ["siteId", "shipId"] : ["visitId"]),
    ...(cmd.type === "delete" ? [] : draft)]);
  check(cmd.confirm === undefined || cmd.confirm === true);
  const source = cmd.type === "visit" ? null : await tx.visit.findFirst({
    where: { ownerId, id: id(cmd.visitId) }, select: selectVisit,
  });
  check(cmd.type === "visit" || source, "unavailable");
  if (cmd.type === "delete") {
    if (!cmd.confirm) return { status: "confirmDelete" as const, visit: describe(source!) };
    await tx.visit.delete({ where: { ownerId, id: source!.id } });
    return { status: "saved" as const };
  }

  let siteId = source?.siteId;
  if (cmd.type === "visit") {
    if (cmd.shipId !== undefined) {
      const ship = await tx.ship.findUnique({ where: { id: id(cmd.shipId) }, select: { siteId: true } });
      check(ship, "unavailable");
      check(cmd.siteId === undefined || id(cmd.siteId) === ship.siteId, "stale");
      siteId = ship.siteId;
    } else {
      check(cmd.siteId !== undefined);
      siteId = id(cmd.siteId);
    }
  }
  check(siteId, "unavailable");
  const visitedOn = cmd.visitedOn === undefined ? source?.visitedOn ?? null : calendarDay(cmd.visitedOn);
  const changedDay = !source || dayString(source.visitedOn) !== dayString(visitedOn);
  const matches = visitedOn && changedDay ? await tx.visit.findMany({
    where: { ownerId, siteId, visitedOn, ...(source && { id: { not: source.id } }) },
    select: selectVisit, orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  }) : [];
  const plan = planVisit(cmd, siteId, source, matches);
  if (plan.status !== "ready") return plan;

  // Only new memberships reach the association trigger. Retained ships may have moved.
  const data = { visitedOn, notes: plan.notes };
  const where = { id: plan.targetId, ownerId };
  const event = plan.targetId
    ? await tx.visit.update({ where, data: { ...data, updatedAt: new Date() }, select: { id: true } })
    : await tx.visit.create({ data: { ...data, ownerId, siteId }, select: { id: true } });
  if (plan.removals.length) {
    await tx.visitShip.deleteMany({ where: { visitId: event.id, shipId: { in: plan.removals } } });
  }
  if (plan.additions.length) {
    await tx.visitShip.createMany({ data: plan.additions.map(shipId => ({ visitId: event.id, shipId })) });
  }
  if (plan.retire) await tx.visit.delete({ where: { ownerId, id: plan.retire } });
  return { status: "saved" as const, visitId: event.id };
}
