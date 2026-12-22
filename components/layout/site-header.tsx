import Link from "next/link";
import { Anchor, UserRound } from "lucide-react";

import { logout } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { profileDestination } from "@/lib/identity";
import { getViewer } from "@/lib/auth";

const navigation = [
  { href: "/map", label: "Explore map" },
  { href: "/community", label: "Community" },
];

export async function SiteHeader() {
  const viewer = await getViewer();

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/95 text-white backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 max-[380px]:px-2 lg:px-8">
        <Link href="/" className="flex items-center gap-3 font-bold tracking-tight">
          <span className="grid size-9 place-items-center rounded-full bg-amber-400 text-slate-950">
            <Anchor className="size-5" aria-hidden="true" />
          </span>
          <span className="hidden min-[520px]:inline">Warship Explorer</span>
        </Link>
        <nav className="flex items-center gap-1" aria-label="Main navigation">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-full px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white max-[380px]:px-1.5 max-[380px]:text-xs sm:px-4">
              {item.label}
            </Link>
          ))}
          {viewer ? (
            <div className="ml-1 flex items-center gap-1 sm:ml-2 sm:gap-2">
              <Link
                href={profileDestination(viewer)}
                aria-label="Profile"
                title="Profile"
                className="inline-flex items-center gap-2 rounded-full px-2.5 py-2 text-sm font-semibold text-slate-200 hover:bg-white/10 hover:text-white sm:px-3"
              >
                <UserRound className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Profile</span>
              </Link>
              <form action={logout}>
                <Button type="submit" variant="ghost" className="text-slate-200 hover:bg-white/10 hover:text-white max-[380px]:px-2 max-[380px]:text-xs">
                  Log out
                </Button>
              </form>
            </div>
          ) : (
            <Button asChild className="ml-1 sm:ml-2">
              <Link href="/auth/login">Sign in</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
