import { createHash } from "node:crypto";

export type AvatarState = { id: string; avatarUrl: string | null; updatedAt: Date };

// A stale tab must not edit a different signed-in account, even if both use initials.
export function avatarRevision({ id, avatarUrl, updatedAt }: AvatarState) {
  return createHash("sha256").update(JSON.stringify([id, avatarUrl, updatedAt])).digest("hex");
}
