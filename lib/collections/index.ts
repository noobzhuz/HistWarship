import "server-only";
import { unstable_noStore as noStore } from "next/cache";
import { getViewer, requireUser } from "../auth";
import { prisma } from "../prisma";
import { collection, history, overlay, read, type CollectionQuery, type HistoryQuery, type Subject } from "./read";
import { submit, type Command } from "./write";

// No shared cache and no HTTP endpoints. Route handlers consuming these services
// must also send private, no-store and protect mutations against cross-site requests.
export function getCollection(subject: Subject, query: CollectionQuery = {}) {
  noStore();
  return read(prisma, getViewer, subject, context => collection(context, query));
}

export function getVisitHistory(subject: Subject, query: HistoryQuery = {}) {
  noStore();
  return read(prisma, getViewer, subject, context => history(context, query));
}

export function getMyMapStates() {
  noStore();
  return read(prisma, getViewer, { self: true }, overlay);
}

export function changeCollection(expectedVersion: string, command: Command) {
  return submit(prisma, requireUser, expectedVersion, command);
}
