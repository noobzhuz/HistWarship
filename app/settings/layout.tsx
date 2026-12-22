import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { SettingsNav } from "./settings-nav";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings", robots: { index: false } };

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  if (!await getViewer()) redirect("/auth/login");
  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:py-12">
      <h1 className="text-3xl font-black tracking-tight">Settings</h1>
      <div className="mt-6 grid gap-8 md:grid-cols-[210px_minmax(0,1fr)] md:gap-12">
        <SettingsNav />
        <div className="min-w-0 max-w-3xl">{children}</div>
      </div>
    </div>
  );
}
