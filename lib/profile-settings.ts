import { formOwner, staleForm, type Authenticate } from "./profile-form";
import type { PrismaClient } from "@prisma/client";
import { validateBio, validateDisplayName } from "./identity";
import { coverSelect, eligibleCover } from "./profile-cover";

export const privacySelect = {
  bioPublic: true, joinDatePublic: true, postListPublic: true, commentListPublic: true,
} as const;
export type Privacy = Record<keyof typeof privacySelect, boolean>;

export async function saveSettings(
  db: Pick<PrismaClient, "userProfile" | "ship">,
  authenticate: Authenticate,
  form: FormData,
) {
  const owner = await formOwner(db, authenticate, form);
  if (!owner?.username) return staleForm;
  const where = { id: owner.id, updatedAt: owner.updatedAt, username: owner.username };
  const field = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value : null;
  };
  if (field("section") === "privacy") {
    const data = {} as Privacy;
    for (const key of Object.keys(privacySelect) as (keyof Privacy)[]) {
      const value = field(key);
      if (value !== "public" && value !== "private") return "Choose a visibility for every field.";
      data[key] = value === "public";
    }
    if (data.bioPublic && "error" in validateBio(owner.bio)) {
      return "Review your bio in Edit profile before publishing it.";
    }
    const result = await db.userProfile.updateMany({ where, data });
    return result.count ? null : staleForm;
  }
  if (field("section") !== "profile") return "Invalid settings section.";
  const name = validateDisplayName(field("displayName") ?? "");
  if ("error" in name) return name.error;
  const text = field("bio");
  const cover = field("cover");
  const position = field("position");
  if (text === null || cover === null || !position || !/^(100|[1-9]?\d)$/.test(position)) {
    return "Check your profile and choose a cover position between 0 and 100.";
  }
  const bio = validateBio(text);
  if ("error" in bio) return bio.error;
  if (cover && !eligibleCover(await db.ship.findUnique({ where: { id: cover }, select: coverSelect }))) {
    return "That photograph is unavailable. Choose another ship.";
  }
  const result = await db.userProfile.updateMany({
    where,
    data: { displayName: name.value, bio: bio.value, coverShipId: cover || null, coverPositionY: cover ? Number(position) : 50 },
  });
  return result.count ? null : staleForm;
}
