"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { collectionChanged } from "@/lib/collections/changes";
import { Check, ChevronDown, Flag, Star } from "lucide-react";
import type { Command, submit } from "@/lib/collections/write";
import type { Target } from "./detail-actions";
import { Modal, VisitEditor, VisitHistory, type Entry, type HistoryData } from "./visits";
import "./actions.css";

type State = { version: string; favorite: boolean; want: boolean; visits: number };
type Prompt = Exclude<Awaited<ReturnType<typeof submit>>, { status: "saved" }>;
const endpoint = "/api/account/collection";

export function ActionBar({ target, account }: { target: Target; account: string }) {
  const { ship, site } = target;
  const [state, setState] = useState<State>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<"favorite" | "want">();
  const [menu, setMenu] = useState(false);
  const [panel, setPanel] = useState<"history" | "editor" | "cascade">();
  const [history, setHistory] = useState<HistoryData>();
  const [entry, setEntry] = useState<Entry>();
  const [prompt, setPrompt] = useState<Prompt>();
  const lock = useRef(false);
  const dropdown = useRef<HTMLDivElement>(null);
  const close = useCallback(() => {
    setPanel(undefined);
    setPrompt(undefined);
    setEntry(undefined);
    setHistory(undefined);
    setMenu(false);
  }, []);

  const request = useCallback(async (payload: { history?: boolean; offset?: number; command?: Command; version?: string } = {}) => {
    if (lock.current) return;
    if (!account) {
      location.assign("/auth/login?next=" + encodeURIComponent(location.pathname));
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account, siteId: site.id, shipId: ship?.id, ...payload }),
      });
      if (response.status === 401) {
        close();
        location.reload();
        return;
      }
      const data = await response.json();
      if (response.status === 409) {
        close();
        setState(undefined);
        setError("Your collection changed. Refresh and review before trying again.");
        return;
      }
      if (!response.ok) throw new Error(data.code);
      if (data.status === "state") {
        setState(data.state);
        if ("command" in payload) {
          close();
          collectionChanged(data.state.version);
        }
      } else if ("history" in payload) {
        setHistory({ ...data, offset: payload.offset });
        setPanel("history");
      } else {
        setPrompt(data);
        if (data.status === "confirmCascade") setPanel("cascade");
      }
    } catch {
      setError("Couldn’t confirm the change. Check your connection and try again.");
    } finally {
      setPending(undefined);
      setBusy(false);
      lock.current = false;
    }
  }, [account, close, ship?.id, site.id]);

  useEffect(() => {
    if (!account) return;
    const sync = () => { if (!document.hidden && !lock.current) void request(); };
    const restore = (e: PageTransitionEvent) => { if (e.persisted) location.reload(); };
    sync();
    window.addEventListener("pageshow", restore);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.removeEventListener("pageshow", restore);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [request, account]);
  useEffect(() => {
    const outside = (e: PointerEvent) => { if (!dropdown.current?.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);

  const [base, setBase] = useState("");
  const send = (command: Command, version = base) => request({ command, version });
  const edit = (visit?: Entry) => {
    if (!account) return void request();
    setMenu(false);
    setBase((visit ? history?.version : state?.version) ?? "");
    setEntry(visit);
    setPrompt(undefined);
    setPanel("editor");
  };
  const loadHistory = (offset = 0) => {
    setMenu(false);
    setPrompt(undefined);
    void request({ history: true, offset });
  };
  const inactive = busy || (!!account && !state);
  const message = error && <p role="alert" className="text-sm font-semibold text-red-800">{error}{" "}
    {!panel && <button className="underline" onClick={() => void request()}>Refresh</button>}</p>;
  const count = state?.visits ?? 0;
  const activeCascade = prompt?.status === "confirmCascade" ? prompt.impact : null;
  return <div className="collection-ui border-b border-slate-200 bg-white">
    <div className="mx-auto max-w-7xl px-2 py-3 sm:px-5 lg:px-8">
      <div role="group" aria-label="My collection" aria-busy={busy} className="flex gap-1.5 sm:gap-3">
        {(["favorite", "want"] as const).map(key => {
          const favorite = key === "favorite";
          const Icon = favorite ? Star : Flag;
          const on = pending === key ? !state?.[key] : !!state?.[key];
          const kind = favorite ? "FAVORITE" : "WANT_TO_VISIT";
          return <button key={key} disabled={inactive} className={"mark " + key} aria-pressed={on}
            onClick={() => {
              if (lock.current) return;
              if (account && (ship || !on)) setPending(key);
              void send(!ship && on ? { type: "clearSite", kind, siteId: site.id } :
                { type: "intent", kind, siteId: site.id, shipId: ship?.id, enabled: !on }, state?.version);
            }}>
            <Icon aria-hidden="true" fill={on ? "currentColor" : "none"} />
            {favorite ? "Favorite" : "Want to visit"}
          </button>;
        })}
        <div className="relative" ref={dropdown} onKeyDown={e => {
          if (e.key === "Escape") { setMenu(false); dropdown.current?.querySelector("button")?.focus(); }
        }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false); }}>
          <button className="mark visited" disabled={inactive} aria-pressed={count > 0}
            aria-expanded={count ? menu : undefined} onClick={() => count ? setMenu(!menu) : edit()}>
            <Check strokeWidth={3} aria-hidden="true" />Visited{count > 0 && <> · {count}<ChevronDown className="arrow" /></>}
          </button>
          {menu && <div className="absolute right-0 z-30 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 text-sm font-semibold shadow-lg">
            <button className="option" onClick={() => edit()}>Record another visit</button>
            <button className="option" onClick={() => loadHistory()}>Visit history</button>
          </div>}
        </div>
      </div>
      {!panel && message}
    </div>
    {panel && <Modal title={panel === "cascade" ? "Clear museum and ships?" : panel === "history" ? "Visit history" : entry ? "Edit visit" : "Record a visit"}
      name={(ship ?? site).name} close={close} busy={busy}>
      {message}
      {panel === "cascade" && activeCascade && prompt && <>
        <p>Remove {activeCascade.kind === "FAVORITE" ? "Favorite" : "Want to visit"} from {site.name} and
          <strong> {activeCascade.shipIds.length} associated {activeCascade.shipIds.length === 1 ? "ship" : "ships"}</strong>? Your other selections and visits will stay unchanged.</p>
        <footer><button onClick={close}>Cancel</button><button className="danger" onClick={() => void send({
          type: "clearSite", siteId: site.id, kind: activeCascade.kind, confirm: activeCascade,
        }, prompt.version)}>Clear selection</button></footer>
      </>}
      {panel === "editor" && <VisitEditor target={target} entry={entry} history={history} prompt={prompt}
        clearPrompt={() => setPrompt(undefined)} cancel={close} send={send} />}
      {panel === "history" && history && <VisitHistory target={target} data={history} edit={edit} page={loadHistory}
        send={command => send(command, history.version)} />}
    </Modal>}
  </div>;
}
