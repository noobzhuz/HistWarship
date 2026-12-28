import { Check, Map as MapIcon, RefreshCw } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useMap } from "react-leaflet";
import { fallbackKey, preferenceKey, startBasemap, type BasemapMode, type Provider } from "@/lib/basemap";
import { readBasemap } from "@/lib/map-navigation";
import { hasArcGIS, mountBasemap } from "./basemap-layer";
import { Disclosure } from "./map-controls";

const labels = { auto: "Auto", osm: "OpenStreetMap", arcgis: "ArcGIS" };

function initialAttempt(override?: Provider) {
  let preference = null, remembered = false;
  try { preference = localStorage.getItem(preferenceKey); } catch { /* Storage may be blocked. */ }
  try { remembered = sessionStorage.getItem(fallbackKey) === "arcgis"; } catch { /* Optional. */ }
  return startBasemap(preference, remembered, hasArcGIS, override);
}

function rememberFallback(active: boolean) {
  try {
    if (active) sessionStorage.setItem(fallbackKey, "arcgis");
    else sessionStorage.removeItem(fallbackKey);
  } catch { /* Keep the current layer even without browser storage. */ }
}

export function BasemapControl() {
  const override = readBasemap(useSearchParams());
  return <Selector key={override ?? "default"} override={override} />;
}

function Selector({ override }: { override?: Provider }) {
  const map = useMap();
  const [attempt, setAttempt] = useState(() => initialAttempt(override));
  const [failed, setFailed] = useState(false);
  const { provider, mode } = attempt;

  useEffect(() => {
    const { provider, mode, alternate } = attempt;
    return mountBasemap(map, provider, health => {
      if (mode === "auto") rememberFallback(provider === "arcgis" && health === "ready");
      if (health === "failed" && alternate) {
        // Consume the only alternate. Further attempts require an explicit retry.
        setAttempt({ mode, provider: alternate });
      } else {
        setFailed(health === "failed");
      }
    });
  }, [map, attempt]);

  function choose(next: BasemapMode) {
    // Opening a test URL never writes a preference. An explicit choice exits it.
    if (override) {
      const url = new URL(location.href);
      url.searchParams.delete("basemap");
      history.replaceState(null, "", url);
    }
    try {
      if (next === "auto") localStorage.removeItem(preferenceKey);
      else localStorage.setItem(preferenceKey, next);
    } catch { /* The choice still works in memory. */ }
    if (next === "auto") rememberFallback(false);
    setFailed(false);
    setAttempt(startBasemap(next, false, hasArcGIS));
  }

  return <>
    <Disclosure above compact label={<><MapIcon aria-hidden size={18} /><span className="max-md:sr-only">Basemap</span></>}>
      <div role="group" aria-label="Basemap">
        {(["auto", "osm", "arcgis"] as const).map(option => {
          const disabled = option === "arcgis" && !hasArcGIS;
          const selected = option === mode;
          return <button type="button" key={option} disabled={disabled} aria-pressed={selected} onClick={() => choose(option)}
            className="flex min-h-11 w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-slate-100 aria-pressed:bg-slate-900 aria-pressed:text-white disabled:opacity-60">
            <span>{labels[option]}
              {option === "auto" && selected && <span className="block text-xs font-normal text-slate-200" aria-live="polite">
                {failed ? "Unavailable" : "Using " + labels[provider]}
              </span>}
            </span>
            {selected && <Check size={17} aria-hidden />}
            {disabled && <span className="text-xs">Unavailable</span>}
          </button>;
        })}
      </div>
    </Disclosure>
    {failed && <div role="alert" className="atlas-panel atlas-retry absolute right-0 bottom-full mb-2 flex w-64 items-center justify-between rounded-2xl bg-white pl-4 pr-1 shadow-lg">
      Basemap unavailable
      <button type="button" onClick={() => {
        setFailed(false);
        setAttempt(startBasemap(mode, false, hasArcGIS));
      }} className="flex min-h-11 items-center gap-1 rounded-xl px-2 text-sky-800 hover:bg-slate-100">
        <RefreshCw size={14} aria-hidden />Retry
      </button>
    </div>}
  </>;
}
