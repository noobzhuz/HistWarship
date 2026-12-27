import { formOwner, staleForm, type Authenticate } from "./profile-form";
import type { PrismaClient } from "@prisma/client";
import { publicAvatar, publicName, validateBio, validateDisplayName, validateUsername } from "./identity";

type Profiles = Pick<PrismaClient, "userProfile">;

export async function saveIdentity(db: Profiles, authenticate: Authenticate, form: FormData): Promise<
  { saved: true; error?: never } | { error: string; saved?: never }
> {
  const owner = await formOwner(db, authenticate, form);
  if (!owner) return { error: staleForm };
  const { id, updatedAt } = owner;
  const display = form.get("displayName");
  const name = validateDisplayName(typeof display === "string" ? display : "");
  if ("error" in name) return name;

  const edit = form.get("mode") === "edit";
  const handle = form.get("username");
  const username = validateUsername(typeof handle === "string" ? handle : "");
  if (!edit && "error" in username) return username;
  if (edit && handle !== null) return { error: "A claimed username cannot be changed." };

  try {
    const result = await db.userProfile.updateMany({
      where: { id, updatedAt, username: edit ? { not: null } : null },
      data: {
        displayName: name.value,
        ...(!edit && "value" in username ? { username: username.value } : {}),
      },
    });
    if (!result.count) return { error: staleForm };
    return { saved: true };
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") {
      return { error: "That username is taken. Choose another." };
    }
    throw error;
  }
}

// Permission flags stay server-side. Recheck them when selecting optional fields.
export async function getPublicProfile(db: Profiles, input: string) {
  const username = validateUsername(input);
  if ("error" in username) return null;
  const flags = await db.userProfile.findUnique({
    where: { username: username.value },
    select: { bioPublic: true, joinDatePublic: true },
  });
  if (!flags) return null;
  const profile = await db.userProfile.findFirst({
    where: { username: username.value, ...flags },
    select: {
      username: true, displayName: true, avatarUrl: true,
      bio: flags.bioPublic, createdAt: flags.joinDatePublic,
    },
  });
  if (!profile?.username) return null;
  const bio = validateBio(profile.bio ?? null);
  return {
    username: profile.username,
    displayName: publicName(profile.displayName),
    avatarUrl: publicAvatar(profile.avatarUrl),
    ...(flags.bioPublic && "value" in bio && bio.value ? { bio: bio.value } : {}),
    ...(flags.joinDatePublic ? { joined: profile.createdAt.toISOString().slice(0, 7) } : {}),
  };
}
