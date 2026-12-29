import { Check, Map as MapIcon, RefreshCw } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMap } from "react-leaflet";
import { fallbackKey, preferenceKey, startBasemap, type BasemapMode, type Provider } from "@/lib/basemap";
import { readBasemap } from "@/lib/map-navigation";
import { hasArcGIS, mountBasemap, osmCooldown } from "./basemap-layer";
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

function FailureNotice({ provider, retry, choose }: {
  provider: Provider; retry: () => void; choose: (provider: Provider) => void;
}) {
  const other = provider === "osm" ? "arcgis" : "osm";
  const [until] = useState(osmCooldown);
  const [now, setNow] = useState(Date.now);
  const cooling = until > now;
  useEffect(() => {
    if (!cooling) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [cooling]);
  const limited = cooling && provider === "osm";
  return <div role="alert" className="atlas-panel atlas-retry absolute right-0 bottom-full mb-2 w-64 overflow-auto rounded-2xl bg-white p-3 shadow-lg">
    <span>{limited ? "OpenStreetMap temporarily restricted." : labels[provider] + " unavailable. Check your connection."}</span>
    {cooling && <span className="block text-xs">{`OpenStreetMap retry in ${Math.ceil((until - now) / 1000)}s`}</span>}
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={limited} onClick={retry}
        className="flex min-h-11 items-center gap-1 text-sky-800 disabled:opacity-60">
        <RefreshCw size={14} aria-hidden /><span>Retry</span>
      </button>
      {hasArcGIS && <button type="button" disabled={cooling && other === "osm"}
        className="min-h-11 text-sky-800 disabled:opacity-60" onClick={() => choose(other)}>
        {`Use ${labels[other]}`}
      </button>}
    </div>
  </div>;
}

export function BasemapControl() {
  const override = readBasemap(useSearchParams());
  const map = useMap();
  const [attempt, setAttempt] = useState(() => initialAttempt(override));
  const [lastOverride, setLastOverride] = useState(override);
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);
  const { provider, mode } = attempt;
  if (lastOverride !== override) {
    setLastOverride(override);
    setAttempt(initialAttempt(override));
    setFailed(false);
  }

  // Mode and URL changes can update policy without replacing a healthy layer.
  const policy = useRef(attempt);
  useLayoutEffect(() => { policy.current = attempt; }, [attempt]);
  useEffect(() => mountBasemap(map, provider, health => {
    const current = policy.current;
    if (current.provider !== provider) return;
    if (current.mode === "auto") rememberFallback(provider === "arcgis" && health === "ready");
    if (health === "failed" && current.alternate) {
      // Consume the only alternate. Further attempts require an explicit retry.
      setAttempt({ mode: current.mode, provider: current.alternate });
    } else {
      setFailed(health === "failed");
    }
  }), [map, provider, retry]);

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
    if (failed) setRetry(count => count + 1);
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
    {failed && <FailureNotice provider={provider} choose={choose} retry={() => {
      setFailed(false);
      setRetry(count => count + 1);
      setAttempt(startBasemap(mode, false, hasArcGIS));
    }} />}
  </>;
}
