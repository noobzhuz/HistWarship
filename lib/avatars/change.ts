import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { avatarRevision, type AvatarState } from "./revision";
import { managedKey, type Publisher } from "./storage";

type Profiles = Pick<PrismaClient, "userProfile">;
export async function retire(db: Profiles, storage: Publisher, url: string | null) {
  const key = managedKey(url, storage.publicPrefix);
  if (!key) return;
  // Each write creates a fresh key. An unreferenced old key can never become active again.
  if (await db.userProfile.findFirst({ where: { avatarUrl: url }, select: { id: true } })) return;
  await storage.remove(key);
}

async function cleanup(db: Profiles, storage: Publisher, url: string | null) {
  try {
    await retire(db, storage, url);
  } catch {
    console.warn("Avatar cleanup deferred to manual orphan review.");
  }
}

export async function changeAvatar(db: Profiles, storage: Publisher, previous: AvatarState,
  bytes: Buffer | null, invalidate: () => void) {
  const key = "v1/" + randomUUID() + ".webp";
  const avatarUrl = bytes ? storage.publicPrefix + key : null;
  // A rejected upload may be a collision or a lost response. Only the age-gated
  // sweep can safely reclaim an object whose creation was never acknowledged.
  if (bytes) await storage.upload(key, bytes);
  const updatedAt = new Date(Math.max(Date.now(), previous.updatedAt.getTime() + 1));
  const next = { id: previous.id, avatarUrl, updatedAt };
  let changed;
  try {
    changed = await db.userProfile.updateMany({
      where: { id: previous.id, avatarUrl: previous.avatarUrl, updatedAt: previous.updatedAt },
      data: { avatarUrl, updatedAt },
    });
  } catch {
    // A lost commit acknowledgement is ambiguous. Never race a pending commit with deletion.
    const current = await db.userProfile.findUnique({
      where: { id: previous.id }, select: { avatarUrl: true, updatedAt: true },
    });
    if (current?.avatarUrl !== avatarUrl || current.updatedAt.getTime() !== updatedAt.getTime()) {
      throw new Error("Avatar update not confirmed");
    }
  }
  if (changed?.count === 0) {
    await cleanup(db, storage, avatarUrl);
    return null;
  }
  try { invalidate(); } catch { console.warn("Avatar cache refresh deferred to tag expiry."); }
  await cleanup(db, storage, previous.avatarUrl);
  return { avatarUrl, revision: avatarRevision(next) };
}
