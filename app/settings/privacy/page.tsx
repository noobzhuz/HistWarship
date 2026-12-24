import { RefreshProfile } from "@/components/account/collection-controls";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { privacySelect } from "@/lib/profile-settings";
import { prisma } from "@/lib/prisma";
import { privateSettings, version } from "@/lib/collections/rules";
import { visibilitySelect } from "@/lib/collections/read";
import { CollectionPrivacyEditor, PrivacyEditor } from "../editors";

export default async function PrivacySettings() {
  const viewer = await getViewer();
  if (!viewer) redirect("/auth/login");
  if (!viewer.username) redirect("/account/complete");
  const { collection, ...privacy } = await prisma.userProfile.findUniqueOrThrow({
    where: { id: viewer.id },
    select: { ...privacySelect, collection: { select: { ...visibilitySelect, revision: true } } },
  });
  const { revision, ...preferences } = collection ?? { ...privateSettings, revision: undefined };
  const snapshot = version(viewer.id, revision);
  return <div className="space-y-10">
    <RefreshProfile snapshot={snapshot} />
    <PrivacyEditor username={viewer.username} initial={privacy} />
    <CollectionPrivacyEditor username={viewer.username} initial={preferences} revision={snapshot} />
  </div>;
}
