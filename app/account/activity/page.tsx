import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { profileDestination } from "@/lib/identity";

export const dynamic = "force-dynamic";

export default async function AccountActivityPage() {
  redirect(profileDestination(await getViewer()));
}
