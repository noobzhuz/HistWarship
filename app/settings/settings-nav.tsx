"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LockKeyhole, ShieldCheck, UserRound } from "lucide-react";

const links = [
  { href: "/settings/profile", title: "Edit profile", icon: UserRound },
  { href: "/settings/privacy", title: "Privacy", icon: ShieldCheck },
  { href: "/settings/account", title: "Account", icon: LockKeyhole },
];

export function SettingsNav() {
  const path = usePathname();
  return (
    <nav aria-label="Settings" className="flex flex-wrap gap-1 self-start md:flex-col">
      {links.map(({ href, title, icon: Icon }) => (
        <Link key={href} href={href} aria-current={href === path ? "page" : undefined}
          className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200 aria-[current]:bg-sky-100 aria-[current]:text-sky-950">
          <Icon size={17} className="hidden sm:block" />{title}
        </Link>
      ))}
    </nav>
  );
}
