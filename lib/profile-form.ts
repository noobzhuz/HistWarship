import { createHash } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";

export const profileFormSelect = {
  id: true, username: true, displayName: true, bio: true, bioPublic: true,
  joinDatePublic: true, postListPublic: true, commentListPublic: true,
  coverShipId: true, coverPositionY: true, updatedAt: true,
} as const;

type Snapshot = Prisma.UserProfileGetPayload<{ select: typeof profileFormSelect }>;
export type Authenticate = () => Promise<{ id: string } | null>;
export const staleForm = "Your account or profile changed. Refresh the page and sign in again if needed.";

// Avatar-only changes leave these drafts valid. updatedAt protects the
// interval between checking the current snapshot and writing it.
export function profileFormRevision(row: Snapshot) {
  return createHash("sha256").update(JSON.stringify([
    row.id, row.username, row.displayName, row.bio, row.bioPublic, row.joinDatePublic,
    row.postListPublic, row.commentListPublic, row.coverShipId, row.coverPositionY,
  ])).digest("hex");
}

export async function formOwner(db: Pick<PrismaClient, "userProfile">, authenticate: Authenticate, form: FormData) {
  const viewer = await authenticate();
  const revisions = form.getAll("profileRevision");
  if (!viewer || revisions.length !== 1 || typeof revisions[0] !== "string") return null;
  const row = await db.userProfile.findUnique({ where: { id: viewer.id }, select: profileFormSelect });
  return row && profileFormRevision(row) === revisions[0] ? row : null;
}
