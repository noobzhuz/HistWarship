"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import type { ActionState, PopupState } from "@/lib/collections/popup";
import type { AtlasMapSite } from "@/lib/map-data";
import { collectionChanged } from "@/lib/collections/changes";
import { Check, ChevronDown, Flag, Star } from "lucide-react";
import type { Command, submit } from "@/lib/collections/write";
import type { Identity, Target } from "./detail-actions";
import { Modal, VisitEditor, VisitHistory, type Entry, type HistoryData } from "./visits";
import "./actions.css";

type State = ActionState & { version: string };
type Popup = { site: AtlasMapSite; signIn: () => void; loading: boolean; shared?: boolean };
const inactiveState: ActionState = { favorite: false, want: false, visits: 0 };
type Prompt = Exclude<Awaited<ReturnType<typeof submit>>, { status: "saved" }>;
const endpoint = "/api/account/collection";

export function ActionBar({ target, account, popup }: { target: Target; account: string; popup?: Popup }) {
  const router = useRouter();
  const { site } = target;
  const [activeShip, setActiveShip] = useState<Identity>();
  const ship = target.ship ?? activeShip;
  const [snapshot, setSnapshot] = useState<PopupState>();
  const isPopup = !!popup;
  const loading = !!popup?.loading;
  const mounted = useRef(false);
  const [state, setState] = useState<State>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<"favorite" | "want">();
  const [menu, setMenu] = useState(false);
  const [panel, setPanel] = useState<"options" | "history" | "editor" | "cascade">();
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

  const request = useCallback(async (payload: { shipId?: string; historic?: boolean; history?: boolean; offset?: number; command?: Command; version?: string } = {}) => {
    if (lock.current) return;
    if (!account) {
      location.assign("/auth/login?next=" + encodeURIComponent(location.pathname));
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const { historic, ...body } = payload;
      const response = await fetch(endpoint, {
        method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account, siteId: site.id, shipId: target.ship?.id, popup: isPopup, ...body }),
      });
      const data = await response.json();
      if (!mounted.current) {
        if (payload.command && data.status === "state") collectionChanged();
        return;
      }
      if (response.status === 401) {
        close();
        setSnapshot(undefined);
        if (isPopup) {
          collectionChanged();
          router.refresh();
        } else location.reload();
        return;
      }
      if (response.status === 409) {
        close();
        setSnapshot(undefined);
        setState(undefined);
        setError("Your collection changed. Refresh and review before trying again.");
        return;
      }
      if (!response.ok) throw new Error(data.code);
      if (data.status === "state") {
        if (isPopup) setSnapshot(data.popup);
        else setState(data.state);
        if ("command" in payload) {
          close();
          if (isPopup && !historic) {
            collectionChanged(data.popup.version, { account, siteId: site.id, museum: data.popup.museum });
          } else {
            // A historical ship visit can change a different museum.
            collectionChanged(data.popup?.version ?? data.state?.version);
          }
        }
      } else if ("history" in payload) {
        setHistory({ ...data, offset: payload.offset });
        setPanel("history");
      } else {
        setPrompt(data);
        if (data.status === "confirmCascade") setPanel("cascade");
      }
    } catch {
      if (payload.command && isPopup) {
        if (!mounted.current) collectionChanged();
        close();
        setSnapshot(undefined);
      }
      setError("Couldn’t confirm the change. Check your connection and try again.");
    } finally {
      setPending(undefined);
      setBusy(false);
      lock.current = false;
    }
  }, [account, close, target.ship?.id, site.id, isPopup, router]);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (!account || loading) return;
    if (isPopup) {
      // Map session restoration owns visibility and account changes.
      void request();
      return;
    }
    const sync = () => { if (!document.hidden && !lock.current) void request(); };
    const restore = (e: PageTransitionEvent) => { if (e.persisted) location.reload(); };
    sync();
    window.addEventListener("pageshow", restore);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.removeEventListener("pageshow", restore);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [request, account, isPopup, loading]);
  useEffect(() => {
    if (!menu) return;
    const outside = (e: PointerEvent) => { if (!dropdown.current?.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [menu]);

  const [base, setBase] = useState("");
  const send = (command: Command, version = base) => {
    const event = "visitId" in command && history?.events.find(e => e.visitId === command.visitId);
    return request({ command, version, historic: !!event && event.siteId !== site.id });
  };
  const edit = (visit?: Entry) => {
    if (!account) return void request();
    setMenu(false);
    setBase((visit ? history?.version : snapshot?.version ?? state?.version) ?? "");
    setEntry(visit);
    setPrompt(undefined);
    setPanel("editor");
  };
  const loadHistory = (offset = 0) => {
    setMenu(false);
    setPrompt(undefined);
    void request({ history: true, offset, shipId: ship?.id });
  };
  const inactive = busy || loading || (!!account && !(popup ? snapshot : state));
  const message = error && <p role="alert" className="text-sm font-semibold text-red-800">{error}{" "}
    {!panel && <button className="underline" onClick={() => popup && !popup.shared ? collectionChanged() : void request()}>Refresh</button>}</p>;
  const activeCascade = prompt?.status === "confirmCascade" ? prompt.impact : null;
  const options = <>
    <button className="option" onClick={() => edit()}>Record another visit</button>
    <button className="option" onClick={() => loadHistory()}>Visit history</button>
  </>;
  const dialogTarget = ship ? { site, ship } : target;

  function controls(row?: Identity) {
    const values = popup ? (row ? snapshot?.ships[row.id] : snapshot?.museum) : state;
    const { favorite, want, visits } = values ?? inactiveState;
    const name = (row ?? site).name;
    const compact = popup && !!row;
    const label = (action: string) => popup ? action + " · " + name : undefined;
    const visitLabel = label(visits ? "Visited (" + visits + ")" : "Record a visit");
    function start() {
      if (lock.current) return false;
      if (popup && !account) { popup.signIn(); return false; }
      setActiveShip(row);
      return true;
    }
    return <div role="group" aria-label={popup ? name + " collection" : "My collection"} aria-busy={busy || loading}
      className={compact ? "ship-actions" : "flex gap-1.5 sm:gap-3"}>
      {(["favorite", "want"] as const).map(key => {
        const star = key === "favorite";
        const Icon = star ? Star : Flag;
        const value = star ? favorite : want;
        const on = pending === key && row?.id === ship?.id ? !value : value;
        const kind = star ? "FAVORITE" : "WANT_TO_VISIT";
        const text = star ? "Favorite" : "Want to visit";
        return <button key={key} disabled={inactive} className={"mark " + key} aria-pressed={on}
          title={label(text)} aria-label={label(text)}
          onClick={() => {
            if (!start()) return;
            if (account && (row || !on)) setPending(key);
            void send(!row && on ? { type: "clearSite", kind, siteId: site.id } :
              { type: "intent", kind, siteId: site.id, shipId: row?.id, enabled: !on }, snapshot?.version ?? state?.version);
          }}>
          <Icon aria-hidden="true" fill={on ? "currentColor" : "none"} />
          {!compact && text}
        </button>;
      })}
      <div className="relative" ref={popup ? undefined : dropdown} onKeyDown={e => {
        if (e.key === "Escape" && menu) { setMenu(false); dropdown.current?.querySelector("button")?.focus(); }
      }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false); }}>
        <button className="mark visited" disabled={inactive} aria-pressed={visits > 0}
          title={visitLabel} aria-label={visitLabel} aria-haspopup={popup ? "dialog" : undefined}
          aria-expanded={!popup && visits ? menu : undefined} onClick={() => {
            if (!start()) return;
            if (!visits) edit();
            else if (popup) setPanel("options");
            else setMenu(!menu);
          }}>
          <Check strokeWidth={3} aria-hidden="true" />
          {!compact && <span>{visits > 0 ? `Visited · ${visits}` : "Visited"}</span>}
          {!compact && !popup && visits > 0 && <ChevronDown className="arrow" />}
        </button>
        {menu && <div className="absolute right-0 z-30 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 text-sm font-semibold shadow-lg">{options}</div>}
      </div>
    </div>;
  }

  const dialog = panel && <Modal title={panel === "options" ? "Visits" : panel === "cascade" ? "Clear museum and ships?" : panel === "history" ? "Visit history" : entry ? "Edit visit" : "Record a visit"}
      name={(ship ?? site).name} close={close} busy={busy}>
      {message}
      {panel === "options" && options}
      {panel === "cascade" && activeCascade && prompt && <>
        <p>Remove {activeCascade.kind === "FAVORITE" ? "Favorite" : "Want to visit"} from {site.name} and
          <strong> {activeCascade.shipIds.length} associated {activeCascade.shipIds.length === 1 ? "ship" : "ships"}</strong>? Your other selections and visits will stay unchanged.</p>
        <footer><button onClick={close}>Cancel</button><button className="danger" onClick={() => void send({
          type: "clearSite", siteId: site.id, kind: activeCascade.kind, confirm: activeCascade,
        }, prompt.version)}>Clear selection</button></footer>
      </>}
      {panel === "editor" && <VisitEditor target={dialogTarget} entry={entry} history={history} prompt={prompt}
        clearPrompt={() => setPrompt(undefined)} cancel={close} send={send} />}
      {panel === "history" && history && <VisitHistory target={dialogTarget} data={history} edit={edit} page={loadHistory}
        send={command => send(command, history.version)} />}
    </Modal>;
  if (popup) return <div className="collection-ui popup-actions">
    {controls()}
    {!panel && message}
    <h3 className="mt-4 text-[11px] font-bold tracking-widest text-slate-500 uppercase">Ships here · {popup.site.ships.length}</h3>
    <ul>{popup.site.ships.map(row => <li key={row.id} className="flex items-center justify-between gap-2">
      <Link prefetch={false} className="min-w-0 py-2 font-semibold hover:underline" href={"/ships/" + row.slug}>{row.name}</Link>
      {controls(row)}
    </li>)}</ul>
    {dialog && createPortal(<div className="collection-ui font-sans">{dialog}</div>, document.body)}
  </div>;

  return <div className="collection-ui border-b border-slate-200 bg-white">
    <div className="mx-auto max-w-7xl px-2 py-3 sm:px-5 lg:px-8">
      {controls(target.ship)}
      {!panel && message}
    </div>
    {dialog}
  </div>;
}
