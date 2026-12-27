import { profileFormRevision, profileFormSelect } from "@/lib/profile-form";
import { avatarRevision } from "@/lib/avatars/revision";
import { publicAvatar } from "@/lib/identity";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { coverSelect, eligibleCover } from "@/lib/profile-cover";
import { ProfileEditor } from "../editors";

export default async function ProfileSettings() {
  const viewer = await getViewer();
  if (!viewer) redirect("/auth/login");
  if (!viewer.username) redirect("/account/complete");
  const [profile, ships] = await Promise.all([
    prisma.userProfile.findUniqueOrThrow({
      where: { id: viewer.id },
      select: { ...profileFormSelect, avatarUrl: true, createdAt: true },
    }),
    prisma.ship.findMany({
      where: { heroImageUrl: { startsWith: "/images/ships/" } },
      select: coverSelect, orderBy: { name: "asc" },
    }),
  ]);
  const covers = ships.map(eligibleCover).filter(cover => cover !== null);
  const cover = covers.find(ship => ship.id === profile.coverShipId);
  const formRevision = profileFormRevision(profile);
  return <ProfileEditor key={formRevision} formRevision={formRevision} avatarUrl={publicAvatar(profile.avatarUrl)} revision={avatarRevision(profile)}
    username={viewer.username} covers={covers} bioPublic={profile.bioPublic}
    joined={profile.joinDatePublic ? profile.createdAt.toISOString().slice(0, 7) : null}
    initial={{ displayName: profile.displayName ?? "", bio: profile.bio ?? "", cover: cover?.id ?? "", position: cover ? profile.coverPositionY : 50 }} />;
}
