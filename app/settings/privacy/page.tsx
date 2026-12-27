import { RefreshProfile } from "@/components/account/collection-controls";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { profileFormRevision, profileFormSelect } from "@/lib/profile-form";
import { prisma } from "@/lib/prisma";
import { privateSettings, version } from "@/lib/collections/rules";
import { visibilitySelect } from "@/lib/collections/read";
import { CollectionPrivacyEditor, PrivacyEditor } from "../editors";

export default async function PrivacySettings() {
  const viewer = await getViewer();
  if (!viewer) redirect("/auth/login");
  if (!viewer.username) redirect("/account/complete");
  const profile = await prisma.userProfile.findUniqueOrThrow({
    where: { id: viewer.id },
    select: { ...profileFormSelect, collection: { select: { ...visibilitySelect, revision: true } } },
  });
  const { bioPublic, joinDatePublic, postListPublic, commentListPublic } = profile;
  const formRevision = profileFormRevision(profile);
  const { revision, ...preferences } = profile.collection ?? { ...privateSettings, revision: undefined };
  const snapshot = version(viewer.id, revision);
  return <div className="space-y-10">
    <RefreshProfile snapshot={snapshot} />
    <PrivacyEditor key={formRevision} formRevision={formRevision} username={viewer.username}
      initial={{ bioPublic, joinDatePublic, postListPublic, commentListPublic }} />
    <CollectionPrivacyEditor username={viewer.username} initial={preferences} revision={snapshot} />
  </div>;
}
