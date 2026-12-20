"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Landmark, Search, Ship, X } from "lucide-react";

import { communityHref, type CommunityFilters } from "@/lib/community-feed";
import type { CommunityEntityKind } from "@/lib/community-data";
import { cn } from "@/lib/utils";

type Options = {
  items: { slug: string; name: string; detail: string }[];
  hasMore: boolean;
};

function CatalogOptions({ kind, filters, close }: {
  kind: CommunityEntityKind;
  filters: CommunityFilters;
  close: () => void;
}) {
  const [query, setQuery] = useState("");
  const [offset, setOffset] = useState(0);
  const [results, setResults] = useState<Options | "error" | null>(null);
  const label = kind === "ship" ? "ships" : "museums";

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const params = new URLSearchParams({ kind, q: query, offset: String(offset) });
      try {
        const response = await fetch(`/api/search?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error();
        const data: Options = await response.json();
        if (!controller.signal.aborted) setResults(data);
      } catch {
        if (!controller.signal.aborted) setResults("error");
      }
    }, query ? 180 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [kind, query, offset]);

  function goTo(start: number) {
    setOffset(start);
    setResults(null);
  }

  return (
    <div className={cn("absolute top-full z-20 mt-1 w-80 max-w-full rounded-xl border border-slate-200 bg-white p-2 shadow-lg",
      kind === "ship" ? "left-0" : "right-0 sm:right-auto sm:left-32")}>
      <label className="flex items-center gap-2 rounded-lg border border-slate-300 px-2 focus-within:border-sky-700">
        <Search className="size-4 text-slate-500" aria-hidden />
        <input
          autoFocus
          type="search"
          value={query}
          maxLength={120}
          placeholder={`Search ${label}`}
          aria-label={`Search ${label}`}
          className="h-10 min-w-0 flex-1 outline-none sm:text-sm"
          onChange={(event) => {
            setQuery(event.target.value);
            goTo(0);
          }}
        />
      </label>
      <div key={offset} className="mt-1 max-h-[min(18rem,40dvh)] overflow-y-auto overscroll-contain text-sm">
        <Link href={communityHref({ ...filters, [kind]: undefined })} onClick={close} prefetch={false}
          className="block rounded-md px-2 py-2.5 font-semibold text-sky-800 hover:bg-sky-50">
          {kind === "ship" ? "All Ships" : "All Museums"}
        </Link>
        {!results || results === "error" || !results.items.length ? (
          <p role="status" className="p-2 text-slate-600">
            {!results ? "Searching…" : results === "error" ? "Search unavailable. Please try again." : `No matching ${label}.`}
          </p>
        ) : results.items.map((item) => (
          <Link key={item.slug} href={communityHref({ ...filters, [kind]: item.slug })}
            prefetch={false} onClick={close} aria-current={filters[kind] === item.slug ? "true" : undefined}
            className="block rounded-md p-2 hover:bg-sky-50 aria-current:bg-sky-50">
            <span className="block font-semibold">{item.name}</span>
            <span className="text-xs text-slate-600">{item.detail}</span>
          </Link>
        ))}
      </div>
      {results && results !== "error" && (offset > 0 || results.hasMore) && (
        <div className="flex justify-between border-t border-slate-200 text-sm font-semibold text-sky-800">
          <button className="p-2 disabled:invisible" disabled={!offset} onClick={() => goTo(Math.max(0, offset - 12))}>Previous</button>
          <button className="p-2 disabled:invisible" disabled={!results.hasMore} onClick={() => goTo(offset + results.items.length)}>Next</button>
        </div>
      )}
    </div>
  );
}

const tabs = [
  { label: "All", type: undefined },
  { label: "Discussions", type: "discussion" },
  { label: "Trip Reports", type: "trip-report" },
] as const;

const selectors = [
  { kind: "ship", label: "All Ships", Icon: Ship },
  { kind: "site", label: "All Museums", Icon: Landmark },
] as const;

export function FeedControls({ filters, ship, site }: {
  filters: CommunityFilters;
  ship?: string;
  site?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState<CommunityEntityKind | null>(null);
  const controls = useRef<HTMLDivElement>(null);
  const names = { ship, site };

  useEffect(() => {
    if (!open) return;
    function dismiss(event: Event) {
      if (!controls.current?.contains(event.target as Node)) setOpen(null);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);

  return (
    <>
      <nav aria-label="Post type" className="flex gap-5 border-b border-slate-200 sm:gap-8">
        {tabs.map(({ label, type }) => (
          <Link key={label} href={communityHref({ ...filters, type })} prefetch={false}
            aria-current={filters.type === type ? "page" : undefined}
            className="-mb-px border-b-2 border-transparent py-3 text-sm font-bold text-slate-600 hover:text-sky-800 aria-[current=page]:border-sky-800 aria-[current=page]:text-sky-900">
            {label}
          </Link>
        ))}
      </nav>
      <div className="flex items-center justify-between gap-1 border-b border-slate-200 py-3 text-xs font-semibold sm:text-sm">
        <div ref={controls} className="relative flex min-w-0 flex-1 gap-1 min-[360px]:gap-2"
          onKeyDown={(event) => {
            if (event.key === "Escape" && open) {
              controls.current?.querySelector<HTMLButtonElement>(`[data-filter="${open}"]`)?.focus();
              setOpen(null);
            }
          }}>
          {selectors.map(({ kind, label, Icon }) => (
            <div key={kind} className={cn("flex min-w-0 max-w-[48%] rounded-lg border bg-white",
              filters[kind] ? "border-sky-200 text-sky-900" : "border-slate-300 text-slate-700")}>
              <button data-filter={kind} aria-expanded={open === kind} title={names[kind] ?? label}
                onClick={() => setOpen(open === kind ? null : kind)}
                className="flex h-9 min-w-0 items-center gap-1 px-1.5 hover:text-sky-800 min-[360px]:px-2 sm:gap-2 sm:px-3">
                <Icon className="hidden size-4 shrink-0 sm:block" aria-hidden />
                <span className="truncate">{names[kind] ?? label}</span>
                <ChevronDown className="size-3.5 shrink-0" aria-hidden />
              </button>
              {filters[kind] && (
                <Link aria-label={`Clear ${kind === "ship" ? "ship" : "museum"} filter`}
                  href={communityHref({ ...filters, [kind]: undefined })} onClick={() => setOpen(null)}
                  className="grid w-7 shrink-0 place-items-center rounded-r-lg border-l border-sky-100 hover:bg-sky-50">
                  <X className="size-3.5" aria-hidden />
                </Link>
              )}
            </div>
          ))}
          {open && <CatalogOptions key={open} kind={open} filters={filters} close={() => setOpen(null)} />}
        </div>
        <label className="relative shrink-0 text-slate-700">
          <select aria-label="Sort posts" value={filters.sort ?? "latest"}
            onChange={(event) => router.push(communityHref({ ...filters, sort: event.target.value === "oldest" ? "oldest" : undefined }))}
            className="h-9 cursor-pointer appearance-none bg-transparent pr-5 pl-1">
            <option value="latest">Latest</option>
            <option value="oldest">Oldest</option>
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-0 size-4 -translate-y-1/2" aria-hidden />
        </label>
      </div>
    </>
  );
}
