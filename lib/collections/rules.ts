import { createHash } from "node:crypto";
import type { IntentKind } from "@prisma/client";

export const privateSettings = {
  favoritesPublic: false, wantToVisitPublic: false, visitedPublic: false,
  visitDatesPublic: false, visitHistoryPublic: false, mapPublic: false,
};
export type Settings = typeof privateSettings;
export type Viewer = () => Promise<{ id: string } | null>;

export function permissions(flags: Settings, owner: boolean) {
  const visited = owner || flags.visitedPublic;
  return {
    owner,
    favorite: owner || flags.favoritesPublic,
    want: owner || flags.wantToVisitPublic,
    visited,
    dates: owner || (visited && flags.visitDatesPublic),
    history: owner || (visited && flags.visitHistoryPublic),
  };
}
export type Access = ReturnType<typeof permissions>;

// Bind even the initial, empty form to the signed-in account. Never use this as authentication.
export function version(owner: string, revision?: string) {
  return createHash("sha256").update(JSON.stringify([owner, revision ?? null])).digest("hex");
}

export class CollectionError extends Error {
  constructor(public readonly code: "invalid" | "stale" | "unavailable" | "notesTooLong") {
    super(code);
  }
}

export function check(ok: unknown, code: CollectionError["code"] = "invalid"): asserts ok {
  if (!ok) throw new CollectionError(code);
}

export function fields(value: object, keys: string[]) {
  check(value && Object.getPrototypeOf(value) === Object.prototype &&
    Object.keys(value).every(key => keys.includes(key)));
}

export function id(value: string) {
  check(typeof value === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(value));
  return value;
}

export function ids(values: string[]) {
  check(Array.isArray(values) && values.length <= 1000);
  return [...new Set(Array.from(values, id))].sort();
}

export function kind(value: IntentKind) {
  check(value === "FAVORITE" || value === "WANT_TO_VISIT");
  return value;
}

export function settings(input: Settings): Settings {
  const keys = Object.keys(privateSettings) as (keyof Settings)[];
  fields(input, keys);
  check(keys.every(key => typeof input[key] === "boolean"));
  return { ...input };
}

export function calendarDay(value: string | null) {
  if (value === null) return null;
  check(typeof value === "string" && /^\d{4}-\d\d-\d\d$/.test(value) && !value.startsWith("0000"));
  const day = new Date(value + "T00:00:00.000Z");
  check(Number.isFinite(day.valueOf()) && dayString(day) === value);
  return day;
}

export function dayString(day: Date | null) {
  return day?.toISOString().slice(0, 10) ?? null;
}

export function note(value: string | null) {
  if (value === null || value === "") return null;
  check(typeof value === "string" && !/[\u0000\uD800-\uDFFF]/u.test(value));
  check(value.length <= 4000 && Array.from(value).length <= 2000, "notesTooLong");
  return value;
}

export function combinedNotes(existing: string | null, incoming: string | null) {
  if (!incoming || existing === incoming) return existing;
  if (!existing) return incoming;
  return existing + "\n\n" + incoming;
}
