import type { PrismaClient } from "@prisma/client";
import { normalizeSquare } from "../images/normalize";
import { maxAvatarBytes, maxCropBytes, side } from "./crop";
import { avatarRevision } from "./revision";
import { changeAvatar } from "./change";
import { approvedAvatarSite, type Publisher } from "./storage";

type Dependencies = {
  db: Pick<PrismaClient, "userProfile">;
  viewer: () => Promise<{ id: string } | null>;
  storage: () => Promise<Publisher>;
  invalidate: () => void;
};

const active = new Map<string, number>();
const attempts = new Map<string, { until: number; count: number }>();
function limited(id: string) {
  const now = Date.now();
  const entry = attempts.get(id);
  if (entry && entry.until > now) return ++entry.count > 30;
  if (attempts.size >= 5000) {
    for (const [key, item] of attempts) if (item.until <= now) attempts.delete(key);
    if (attempts.size >= 5000) return true;
  }
  attempts.set(id, { until: now + 86400000, count: 1 });
  return false;
}

async function readCrop(request: Request) {
  const length = Number(request.headers.get("content-length"));
  if (!request.body || length > maxCropBytes) throw new Error();
  const reader = request.body.getReader();
  const bytes = new Uint8Array(maxCropBytes);
  let offset = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value.length > bytes.length - offset) {
      await reader.cancel();
      throw new Error();
    }
    bytes.set(value, offset);
    offset += value.length;
  }
  if (length && offset !== length) throw new Error();
  return normalizeSquare(bytes.buffer.slice(0, offset), side, maxAvatarBytes);
}

function fail(status: number, error: string) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "private, no-store" } });
}

const conflict = () => fail(409, "Your profile changed. Reopen the editor and try again.");

export async function avatarRequest(request: Request, { db, viewer, storage, invalidate }: Dependencies) {
  const origin = request.headers.get("origin");
  if (!approvedAvatarSite() || !origin || origin !== process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).search) {
    return fail(403, "Use the avatar editor on your profile.");
  }
  const remove = request.method === "DELETE";
  if (!remove && (request.method !== "PUT" || request.headers.get("content-type") !== "image/png")) {
    return fail(415, "Use the avatar editor to prepare a new photo.");
  }
  let activeOwner: string | undefined;
  try {
    const owner = await viewer();
    if (!owner) return fail(401, "Sign in again to edit your avatar.");
    const previous = await db.userProfile.findUnique({
      where: { id: owner.id }, select: { id: true, updatedAt: true, avatarUrl: true },
    });
    if (!previous || request.headers.get("if-match") !== avatarRevision(previous)) return conflict();
    const count = active.get(owner.id) ?? 0;
    if (count >= 2 || limited(owner.id)) return fail(429, "Too many avatar changes. Try again later.");
    activeOwner = owner.id;
    active.set(owner.id, count + 1);
    let bytes = null;
    if (remove && request.body) {
      const reader = request.body.getReader();
      if (!(await reader.read()).done) {
        await reader.cancel();
        return fail(400, "Remove requests must be empty.");
      }
    }
    if (!remove) {
      try { bytes = await readCrop(request); }
      catch { return fail(422, "Could not process this crop. Try a different photo."); }
    }
    let publisher;
    try { publisher = await storage(); }
    catch { return fail(503, "Avatar storage is unavailable. Your avatar is unchanged."); }
    const result = await changeAvatar(db, publisher, previous, bytes, invalidate);
    if (!result) return conflict();
    return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return fail(503, "Could not confirm the avatar change. Check your profile and try again.");
  } finally {
    if (activeOwner) {
      const left = active.get(activeOwner)! - 1;
      if (left) active.set(activeOwner, left);
      else active.delete(activeOwner);
    }
  }
}
