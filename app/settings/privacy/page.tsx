import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { privacySelect } from "@/lib/profile-settings";
import { prisma } from "@/lib/prisma";
import { PrivacyEditor } from "../editors";

export default async function PrivacySettings() {
  const viewer = await getViewer();
  if (!viewer) redirect("/auth/login");
  if (!viewer.username) redirect("/account/complete");
  const privacy = await prisma.userProfile.findUniqueOrThrow({ where: { id: viewer.id }, select: privacySelect });
  return <PrivacyEditor username={viewer.username} initial={privacy} />;
}
