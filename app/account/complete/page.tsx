import Link from "next/link";
import { redirect } from "next/navigation";
import { Anchor } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { profileFormRevision, profileFormSelect } from "@/lib/profile-form";
import { prisma } from "@/lib/prisma";
import { publicName } from "@/lib/identity";
import { getViewer } from "@/lib/auth";
import { IdentityForm } from "./identity-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Community identity", robots: { index: false } };

export default async function CompleteAccountPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/auth/login");
  const profile = await prisma.userProfile.findUniqueOrThrow({ where: { id: viewer.id }, select: profileFormSelect });
  const formRevision = profileFormRevision(profile);

  return (
    <div className="mx-auto max-w-xl px-5 py-12 sm:py-20">
      <Card>
        <CardContent className="p-6 sm:p-10">
          <span className="grid size-12 place-items-center rounded-2xl bg-amber-100 text-amber-800">
            <Anchor className="size-6" aria-hidden />
          </span>
          <p className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-sky-800">Your account</p>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
            {profile.username ? "Edit display name" : "Choose your username"}
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Your display name appears on posts and comments. Both names are public.
          </p>
          <IdentityForm key={formRevision} formRevision={formRevision} username={profile.username}
            displayName={profile.displayName ? publicName(profile.displayName) : ""} />
          <Link href="/community" className="mt-5 block text-center text-sm font-bold text-sky-800 hover:underline">
            {profile.username ? "Back to Community" : "Skip for now"}
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
