"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown, LogOut, Settings, UserRound } from "lucide-react";
import { logout } from "@/app/auth/actions";
import { Avatar } from "@/components/avatar";
import { profileDestination } from "@/lib/identity";

const item = "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-semibold hover:bg-slate-100 focus-visible:bg-sky-50 focus-visible:outline-2 focus-visible:outline-sky-700";

export function AccountMenu({ name, username, url }: {
  name: string; username: string | null; url: string | null;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const path = usePathname();
  const profile = profileDestination({ username });

  useEffect(() => setOpen(false), [path, username]);
  useEffect(() => {
    if (!open) return;
    function outside(event: Event) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    }
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  function navigate(event: KeyboardEvent) {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const items = Array.from(panel.current!.querySelectorAll<HTMLElement>("a, button"));
    const index = items.indexOf(document.activeElement as HTMLElement);
    const last = items.length - 1;
    const next = event.key === "Home" ? 0 : event.key === "End" ? last :
      event.key === "ArrowDown" ? (index + 1) % items.length : index <= 0 ? last : index - 1;
    setOpen(true);
    requestAnimationFrame(() => items[next]?.focus());
  }

  return (
    <div ref={root} onKeyDown={navigate} className="relative ml-1 sm:ml-2">
      <button ref={trigger} type="button" aria-label="Account" aria-expanded={open} aria-controls={id}
        onClick={() => setOpen(!open)}
        className="flex h-11 items-center gap-1 rounded-full py-1 pr-2 pl-1 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-amber-400 aria-expanded:bg-white/10">
        <Avatar name={name} url={url} />
        <ChevronDown size={15} aria-hidden className={open ? "rotate-180" : ""} />
      </button>
      <div id={id} ref={panel} hidden={!open}
        className="absolute top-full right-0 mt-2 max-h-[calc(100dvh-5rem)] w-[min(16rem,calc(100vw-2rem))] divide-y divide-slate-200 overflow-y-auto rounded-2xl bg-white text-slate-800 shadow-xl ring-1 ring-slate-900/10">
        <div className="px-5 py-4 [overflow-wrap:anywhere]">
          <p className="font-bold text-slate-950" dir="auto">{name}</p>
          {username && <p className="mt-0.5 text-sm text-slate-500">@{username}</p>}
        </div>
        <div className="p-2">
          <Link href={profile} className={item} onClick={() => setOpen(false)}><UserRound size={17} aria-hidden />My profile</Link>
          <Link href={username ? "/settings/profile" : profile} className={item} onClick={() => setOpen(false)}><Settings size={17} aria-hidden />Settings</Link>
        </div>
        <form action={logout} className="p-2" onSubmit={() => setOpen(false)}>
          <button type="submit" className={item}><LogOut size={17} aria-hidden />Log out</button>
        </form>
      </div>
    </div>
  );
}
