import L from "leaflet";
import { ChevronDown, Flag, Layers, MapPin, MapPinned, Star, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { filters, type MapFilter } from "@/lib/map-filters";
import { markerStyle } from "@/lib/map-markers";
import { cn } from "@/lib/utils";
import type { ProfileMap } from "./map-loader";
import { collectionChanged } from "@/lib/collections/changes";

const names = { all: "All", marked: "Marked", favorites: "Favorites", want: "Want to visit", visited: "Visited" };
const symbols = {
  all: <MapPin size={16} />, marked: <MapPinned size={16} />,
  favorites: <Star size={17} fill="#FFBF00" />, want: <Flag size={17} fill="#66D4FF" />,
  visited: <Flag size={17} fill="#047857" />,
};
const examples = [
  markerStyle({ favorite: true }), markerStyle({ want: true }), markerStyle({ visited: true }),
  markerStyle({ favorite: true, want: true }), markerStyle({ favorite: true, visited: true }),
  markerStyle({ want: true, visited: true }), markerStyle({ favorite: true, want: true, visited: true }),
];

export function Floating({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    L.DomEvent.disableClickPropagation(el);
    L.DomEvent.disableScrollPropagation(el);
    return () => { L.DomEvent.off(el); };
  }, []);
  return <div ref={ref} data-map-control className={cn("absolute z-[800] font-sans text-sm font-semibold text-slate-900", className)}
    onKeyDown={event => event.stopPropagation()}>{children}</div>;
}

export function Disclosure({ label, children, above = false, compact = false }: {
  label: ReactNode; children: ReactNode; above?: boolean; compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  function close() {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    };
    document.addEventListener("keydown", escape, true);
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", escape, true);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);
  return <div ref={root} className={above ? undefined : "relative"}>
    <button type="button" ref={button} aria-expanded={open} onClick={() => setOpen(!open)}
      className={cn("flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-4 max-[360px]:gap-1 max-[360px]:px-2 shadow-lg hover:bg-slate-50",
        compact && "max-md:size-11 max-md:px-0 aria-expanded:bg-slate-100")}>
      {label}{open && !compact ? <X size={16} /> : !above && <ChevronDown size={16} />}
    </button>
    {open && <div className={cn("absolute max-h-[calc(100dvh-14rem)] overflow-auto rounded-2xl bg-white p-1.5 shadow-xl",
      above ? "atlas-panel bottom-full right-0 mb-2 w-64" : "top-full right-0 mt-2 w-48 max-w-[calc(100vw-8.5rem)]")}
      onClick={e => { if ((e.target as Element).closest("button")) close(); }}>{children}</div>}
  </div>;
}

export function MapFilters({ filter, groups, status, choose, profile }: {
  profile?: ProfileMap;
  filter: MapFilter; groups: Record<MapFilter, unknown[]>; status: "loading" | "ready" | "error";
  choose: (key: MapFilter) => void;
}) {
  const item = (key: MapFilter) => <>
    {symbols[key]}<span>{names[key]}</span>
    <span className="ml-auto rounded-full bg-slate-400/20 px-2 py-0.5 text-xs tabular-nums">
      {key === "all" || status === "ready" ? groups[key].length : status === "error" ? "—" : "…"}
    </span>
  </>;
  const buttons = filters.filter(key => !profile || key !== "all").map(key => <button key={key} type="button" aria-pressed={key === filter}
    disabled={key !== "all" && status !== "ready"} onClick={() => choose(key)}
    className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 max-[360px]:gap-1 max-[360px]:px-2 whitespace-nowrap hover:bg-slate-100 aria-pressed:bg-slate-900 aria-pressed:text-white disabled:opacity-60 lg:w-auto">
    {item(key)}
  </button>);
  const message = status === "error" ? "Personal markers unavailable" :
    status === "loading" ? (filter !== "all" && "Loading personal markers…") :
    !groups[filter].length && (profile && !profile.owner
      ? filter === "marked" ? "No public museums on this map yet" : "No public museums match this filter"
      : ({
      all: "", marked: "No marked museums yet", favorites: "No favorite museums yet",
      want: "No museums marked Want to visit yet", visited: "No museum visits yet",
    })[filter]);
  const reset = profile ? "marked" : "all";
  return <>
    <Floating className="top-3 right-3 lg:right-auto lg:left-1/2 lg:-translate-x-1/2">
      <div role="group" aria-label="Filter museums" className="hidden gap-1 rounded-2xl bg-white p-1 shadow-lg lg:flex">{buttons}</div>
      <div className="lg:hidden"><Disclosure label={item(filter)}>{buttons}</Disclosure></div>
    </Floating>
    {message && <Floating className={cn("top-20 right-3 rounded-xl bg-white px-4 py-2 shadow-lg lg:right-1/2 lg:translate-x-1/2",
      profile && !profile.full ? "max-w-[calc(100%-1.5rem)]" : "max-w-[calc(100%-9rem)]")}>
      <div role="status"><span>{message}</span> {profile && status === "error"
        ? <button type="button" className="p-2 text-sky-800 underline" onClick={() => collectionChanged()}>Retry</button>
        : filter !== reset && <button type="button" className="p-2 text-sky-800 underline" onClick={() => choose(reset)}>
          {profile ? "Show marked" : "Show all"}</button>}
        {profile?.owner && filter === "marked" && status === "ready" &&
          <a className="inline-block p-2 underline" href="/map">Explore museums</a>}
      </div>
    </Floating>}
  </>;
}

export function MapLegend({ profile, personal, pin, cluster }: { profile: boolean; personal: boolean; pin: string; cluster: string }) {
  return <div className="atlas-legend">
    <Disclosure above label={<><Layers size={16} />Legend</>}>
      <ul aria-label="Map legend" className="space-y-1 p-2 text-xs">
        {!profile && <>
        <li className="flex items-center gap-3"><span className="w-7 px-1" dangerouslySetInnerHTML={{ __html: pin }} />Museum</li>
        <li className="flex items-center gap-3"><span className="atlas-legend-cluster size-7 [&_span]:!size-5" dangerouslySetInnerHTML={{ __html: cluster }} />Museums grouped together</li>
        </>}
        {personal && examples.map(example => example && <li key={example.label} className="flex items-center gap-3">
          <span className="w-7 shrink-0" dangerouslySetInnerHTML={{ __html: example.svg }} />
          {example.label.replaceAll(", ", " + ")}
        </li>)}
      </ul>
    </Disclosure>
  </div>;
}
