import L from "leaflet";
import Link from "next/link";
import { ArrowUpRight, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import { ActionBar } from "@/components/collections/action-bar";
import type { AtlasMapSite } from "@/lib/map-data";
import { readBasemap, updateMapNavigationUrl } from "@/lib/map-navigation";
import { markerStyle } from "@/lib/map-markers";
import { readFilter } from "@/lib/map-filters";
import type { ProfileMap } from "./map-loader";
import { collectionChanged } from "@/lib/collections/changes";
import "./museum-popup.css";

type Props = {
  profile?: ProfileMap;
  site: AtlasMapSite;
  account: string;
  status: "guest" | "loading" | "ready" | "error";
  close: () => void;
};

export function MuseumPopup({ site, account, status, close, profile }: Props) {
  const map = useMap();
  const subject = markerStyle(profile?.publicMarks?.[site.id]);
  const root = useRef<HTMLElement>(null);

  // Keep the popup independent of changing marker/cluster layers. Follow the
  // projected point without panning the map when rows or counts change.
  useLayoutEffect(() => {
    const node = root.current!;
    function position() {
      const { x, y } = map.latLngToContainerPoint(site.coordinates);
      const { x: width, y: height } = map.getSize();
      const credits = map.attributionControl?.getContainer()?.offsetHeight ?? 16;
      const bottom = credits + 68;
      const sheet = width < 700 || height < 390;
      node.classList.toggle("museum-sheet", sheet);
      if (sheet) {
        node.classList.remove("museum-near-controls");
        map.getContainer().style.removeProperty("--atlas-panel-space");
        node.style.cssText = "";
        return;
      }
      const right = x < width / 2;
      const cardWidth = Math.min(382, width / 2 - 50);
      const left = right ? x + 40 : x - cardWidth - 40;
      node.style.width = cardWidth + "px";
      node.style.maxHeight = Math.min(460, height - 76 - bottom) + "px";
      const h = node.offsetHeight;
      const top = Math.max(76, Math.min(y - 20 - h / 2, height - h - bottom));
      const leftInset = top < 215 && left < 125 && right ? 128 : 12;
      const cardLeft = Math.max(leftInset, Math.min(width - cardWidth - 12, left));
      node.style.left = cardLeft + "px";
      const rightSpace = width - cardLeft - cardWidth;
      const panelLeft = rightSpace < 280 && cardLeft > rightSpace;
      node.classList.toggle("museum-near-controls", panelLeft);
      map.getContainer().style.setProperty("--atlas-panel-space", (panelLeft ? cardLeft : rightSpace) - 24 + "px");
      node.style.top = top + "px";
      node.style.setProperty("--tip", Math.max(20, Math.min(h - 20, y - 20 - top)) + "px");
      node.classList.toggle("museum-right", right);
    }
    L.DomEvent.disableClickPropagation(node);
    L.DomEvent.disableScrollPropagation(node);
    position();
    const origin = document.activeElement;
    if (origin instanceof HTMLElement && origin.matches(".leaflet-marker-icon:focus-visible")) {
      node.querySelector("button")?.focus({ preventScroll: true });
    }
    const observer = new ResizeObserver(position);
    observer.observe(node);
    const credits = map.attributionControl?.getContainer();
    if (credits) observer.observe(credits);
    map.on("move resize", position);
    return () => {
      if (origin instanceof HTMLElement && origin.matches(".leaflet-marker-icon") && node.contains(document.activeElement)) {
        origin.focus({ preventScroll: true });
      }
      observer.disconnect();
      map.getContainer().style.removeProperty("--atlas-panel-space");
      map.off("move resize", position);
      L.DomEvent.off(node);
    };
  }, [map, site]);

  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector("dialog[open]")) close();
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [close]);

  function signIn() {
    const { lat, lng } = map.getCenter();
    const destination = new URL(profile ? location.href : location.origin + location.pathname);
    const basemap = readBasemap(new URLSearchParams(location.search));
    if (destination.pathname === "/map" && basemap) destination.searchParams.set("basemap", basemap);
    const next = updateMapNavigationUrl(destination.href, {
      filter: profile ? readFilter(location.href) : undefined,
      center: [lat, lng], zoom: map.getZoom(), selectedSiteSlug: site.slug,
    });
    location.assign("/auth/login?next=" + encodeURIComponent(next));
  }

  return <section ref={root} aria-label={site.name} data-map-control className="museum-popup absolute z-[790] rounded-2xl bg-white font-sans text-slate-900 shadow-xl">
    <button type="button" aria-label="Close museum" onClick={close}
      className="absolute top-1 right-1 z-10 grid size-10 place-items-center rounded-full bg-white text-slate-600 hover:bg-slate-100">
      <X size={18} />
    </button>
    <div className="museum-scroll">
      <h2 className="pr-7 text-lg leading-tight font-extrabold">{site.name}</h2>
      <p className="mt-1 mb-3 text-sm text-slate-600">{[site.city, site.region, site.country].filter(Boolean).join(", ")}</p>
      {subject && <div className="mb-2 rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-950">
        <strong>@{profile?.username}</strong> · {subject.label}
      </div>}
      {subject && account && <h3 className="mb-1 text-xs font-bold text-slate-700">Your collection</h3>}
      {status === "guest" && <button type="button" onClick={signIn} className="mb-2 text-sm font-bold text-sky-800 underline">Sign in to manage your collection</button>}
      {status === "error" && <button type="button" className="mb-2 text-sm underline" onClick={() => collectionChanged()}>Retry collection</button>}
      <ActionBar key={account + status} account={account} target={{ site, ships: site.ships }}
        popup={{ site, signIn, shared: !!subject, loading: status === "loading" || status === "error" }} />
      <Link prefetch={false} className="mt-2 inline-flex items-center gap-1 py-1 text-sm font-bold hover:underline"
        href={"/sites/" + site.slug}>View museum site <ArrowUpRight size={16} /></Link>
    </div>
  </section>;
}
