import { useEffect, useRef, useState, type ReactNode } from "react";
import { LockKeyhole, X } from "lucide-react";
import type { Command, submit } from "@/lib/collections/write";
import type { VisitCommand } from "@/lib/collections/visits";
import type { Identity, Target } from "./detail-actions";
import { VisitObject } from "./visit-object";

export type Entry = { visitId: string; siteId: string; visitedOn: string | null; notes: string | null; shipIds: string[] };
export type HistoryData = {
  events: Entry[]; version: string; more: boolean; offset: number;
  sites: (Identity & { ships: Identity[] })[]; moved: Identity[];
};
type Send = (command: Command) => Promise<void>;
export type Prompt = Exclude<Awaited<ReturnType<typeof submit>>, { status: "saved" }> & { labels?: Identity[] };

export function Modal({ title, name, close, children, busy }: {
  title: string; name: string; close: () => void; children: ReactNode; busy: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog ref={dialog} aria-labelledby="visit-title" aria-describedby="visit-target"
    onCancel={e => { e.preventDefault(); if (!busy) close(); }}>
    <div className="mb-5 flex items-start justify-between gap-2">
      <div><h2 id="visit-title" className="text-2xl font-black tracking-tight">{title}</h2>
        <p id="visit-target" className="mt-1 font-semibold text-sky-800">{name}</p></div>
      <button disabled={busy} onClick={close} aria-label="Close dialog" className="rounded-full bg-slate-100 p-2"><X size={18}/></button>
    </div>
    <fieldset disabled={busy} className="min-w-0 space-y-4" aria-busy={busy}>{children}</fieldset>
    <span role="status" className="sr-only">{busy && "Updating collection"}</span>
  </dialog>;
}

function today() {
  const date = new Date();
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-");
}
function names(data: HistoryData | undefined, target: Target) {
  const rows = [...(target.ships ?? []), ...(target.ship ? [target.ship] : []),
    ...(data?.sites.flatMap(s => s.ships) ?? []), ...(data?.moved ?? [])];
  return new Map(rows.map(s => [s.id, s.name]));
}

export function VisitEditor({ target, entry, history, prompt, clearPrompt, send, cancel }: {
  target: Target; entry?: Entry; history?: HistoryData; prompt?: Prompt;
  clearPrompt: () => void; send: Send; cancel: () => void;
}) {
  const [date, setDate] = useState(entry?.visitedOn ?? "");
  const [notes, setNotes] = useState(entry?.notes ?? "");
  const [selected, setSelected] = useState(entry?.shipIds ?? []);
  const [choice, setChoice] = useState<string>();
  const [resolved, setResolved] = useState<string>();
  const source = history?.sites.find(s => s.id === entry?.siteId);
  const ships = source?.ships ?? target.ships ?? [];
  const labels = names(history, target);
  for (const label of prompt?.labels ?? []) labels.set(label.id, label.name);
  const available = [...ships, ...(history?.moved.filter(s => entry?.shipIds.includes(s.id)) ?? [])];
  const choose = prompt?.status === "choose" ? prompt : null;
  const review = prompt?.status === "review" ? prompt : null;
  const pick = choice ?? choose?.selected ?? "";
  const count = Array.from(notes).length;
  const mergedText = resolved ?? review?.proposed.notes ?? "";
  const mergedLength = Array.from(mergedText).length;
  const reset = () => { clearPrompt(); setChoice(undefined); setResolved(undefined); };
  const separate = { mode: "separate" } as const;
  function save(forceSeparate = false) {
    const targetId = review?.target?.visitId ?? (choose ? pick : "");
    const decision = forceSeparate || pick === "separate" ? separate : targetId ? {
      mode: "merge" as const, targetId, resolvedNotes: resolved,
    } : undefined;
    const draft = { visitedOn: date || null, notes: notes || null, shipIds: selected, decision,
      confirm: review && !forceSeparate ? true as const : undefined };
    const command: VisitCommand = entry ? { type: "edit", visitId: entry.visitId, ...draft }
      : { type: "visit", siteId: target.site.id, shipId: target.ship?.id, ...draft };
    void send(command);
  }
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (choose || review) {
      bottom.current?.nextElementSibling?.scrollIntoView({ block: "nearest" });
      bottom.current?.focus({ preventScroll: true });
    }
  }, [choose, review]);
  return <>
    {target.ship && <p className="rounded-xl bg-sky-50 p-3 text-sky-950">
      {entry ? "Recorded at" : "Also records a visit to"} <strong>{source?.name ?? target.site.name}</strong>.
    </p>}
    <div>
      <label className="font-bold" htmlFor="visit-date">Visit date <span className="hint"> · Optional</span></label>
      <div className="mt-2 flex gap-2">
        <input id="visit-date" type="date" min="0001-01-01" max="9999-12-31" value={date}
          onChange={e => { setDate(e.target.value); reset(); }} />
        <button className="secondary" onClick={() => { setDate(today()); reset(); }}>Today</button>
      </div>
    </div>
    {(!target.ship || entry) && available.length > 0 && <fieldset className="rounded-xl border border-slate-200 p-3">
      <legend className="px-1 font-bold">Ships visited <span className="hint">{` · ${selected.length} selected`}</span></legend>
      {available.length > 1 && <div className="mb-1 flex gap-4">
        <button className="link" onClick={() => { setSelected(available.map(s => s.id)); reset(); }}>Select all</button>
        <button className="link" onClick={() => { setSelected([]); reset(); }}>Clear all</button>
      </div>}
      <div className="max-h-40 overflow-y-auto">{available.map(s => <label key={s.id} className="flex items-center gap-3 py-2">
        <input type="checkbox" checked={selected.includes(s.id)} onChange={e => {
          setSelected(e.target.checked ? [...selected, s.id] : selected.filter(x => x !== s.id)); reset();
        }}/>{s.name}</label>)}</div>
      <p className="hint mt-1">Leave all unchecked for a museum-only visit.</p>
    </fieldset>}
    {!!history?.moved.some(s => entry?.shipIds.includes(s.id)) && <p className="hint">A ship has moved since this visit. If you remove it, you may be unable to add it back.</p>}
    <div>
      <div className="mb-2 flex justify-between gap-2">
        <label htmlFor="visit-notes" className="font-bold">Private notes <span className="hint"> · Optional</span></label>
        <span className="hint">{`${count} / 2,000`}</span>
      </div>
      <textarea id="visit-notes" placeholder="What do you want to remember?" rows={3} value={notes}
        onChange={e => { setNotes(e.target.value); reset(); }} />
      {count > 2000 && <p role="alert" className="text-red-800">Shorten your notes to 2,000 characters to save.</p>}
      <p className="hint flex items-center gap-1.5"><LockKeyhole size={13}/>Only you can see these notes.</p>
    </div>
    {(choose || review) && <div ref={bottom} tabIndex={-1} className="space-y-2 rounded-xl bg-sky-50 p-4">
      {choose && <>
        <p className="font-bold">You already have a visit on this date.</p>
        <p>Add to existing visit{choose.candidates.length > 1 && " · Choose one"}</p>
        {choose.candidates.map((v, i) => <label className="block rounded-lg bg-white p-2" key={v.visitId}>
          <input type="radio" name="match" checked={pick === v.visitId} onChange={() => setChoice(v.visitId)} />{" "}
          Visit {i+1} · {v.shipIds.map(k => labels.get(k) ?? "Another ship").join(", ") || "Museum only"}
          {v.notes && <span className="hint block whitespace-pre-wrap">{v.notes}</span>}
        </label>)}
        <label className="block py-1"><input type="radio" name="match" checked={pick === "separate"}
          onChange={() => setChoice("separate")} /> Record a separate visit</label>
      </>}
      {review && <>
        <strong>{review.target ? "Review merged visit" : "Review changes"}</strong>
        <p>{review.proposed.shipIds.map(k => labels.get(k) ?? "Another ship").join(", ") || "Museum only"}</p>
        {review.retireSource && <p>The two visits will become one event.</p>}
        {!!review.removed.length && <p>Remove {review.removed.map(k => labels.get(k)).join(", ")} from this visit only. The museum visit stays.</p>}
        {review.original?.notes && review.original.notes !== notes && <p className="whitespace-pre-wrap">Replacing previous notes: {review.original.notes}</p>}
        {review.target && <>
          <label className="block font-semibold"><span>{`Merged private notes · ${mergedLength} / 2,000`}</span>
            <textarea className="mt-1" rows={3} value={mergedText} onChange={e => setResolved(e.target.value)} />
          </label>
          {mergedLength > 2000 && <p role="alert">Shorten the combined notes or save separately.</p>}
          <button className="link" onClick={() => { setChoice("separate"); void save(true); }}>Record a separate visit</button>
        </>}
      </>}
    </div>}
    <footer><button onClick={cancel}>Cancel</button>
      <button className="primary" disabled={!!choose && !pick || mergedLength > 2000 || count > 2000}
        onClick={() => save()}>{review?.target ? "Confirm merge" : choose && pick !== "separate" ? "Review merge" : review ? "Confirm changes" : entry ? "Save changes" : "Save visit"}</button>
    </footer>
  </>;
}

export function ConfirmVisitRemoval({ event, siteName, remove, ship, send, cancel }: {
  event: Entry; siteName?: string; remove: boolean; ship?: Identity; send: Send; cancel: () => void;
}) {
  return <>
    <strong>{remove ? "Remove ship from this visit?" : "Delete this entire visit?"}</strong>
    <p>{event.visitedOn ?? "Undated"} · {siteName}</p>
    <p>{remove ? `Only ${ship?.name} will be removed. The museum visit, notes and any other ships will stay.`
      : `This deletes the museum visit, its notes and all ${event.shipIds.length} ship entries. Other visits will stay. This cannot be undone.`}</p>
    <footer><button onClick={cancel}>Cancel</button>
      <button className="danger" onClick={() => void send(remove ?
        { type: "edit", visitId: event.visitId, shipIds: event.shipIds.filter(k => k !== ship?.id), confirm: true } :
        { type: "delete", visitId: event.visitId, confirm: true })}>{remove ? "Remove ship" : "Delete visit"}</button></footer>
  </>;
}

export function VisitHistory({ data, target, edit, send, page }: {
  data: HistoryData; target: Target; edit: (entry: Entry) => void; send: Send; page: (offset: number) => void;
}) {
  const [confirm, setConfirm] = useState<{ event: Entry; remove: boolean }>();
  const labels = names(data, target);
  if (confirm) {
    const { event, remove } = confirm;
    return <ConfirmVisitRemoval event={event} remove={remove} ship={target.ship} send={send}
      siteName={data.sites.find(s => s.id === event.siteId)?.name} cancel={() => setConfirm(undefined)} />;
  }
  return <>
    {data.events.map(e => <article key={e.visitId} className="space-y-2 rounded-xl border border-slate-200 p-4">
      <h3 className="font-bold">{e.visitedOn ?? "Undated"} ·{" "}
        <VisitObject kind="Museum" name={data.sites.find(s => s.id === e.siteId)?.name ?? "Unknown museum"} />
      </h3>
      <p className="flex flex-wrap gap-x-3 gap-y-1">{e.shipIds.length
        ? e.shipIds.map(id => <VisitObject key={id} kind="Ship" name={labels.get(id) ?? "Unknown ship"} />)
        : "Museum only"}</p>
      {e.notes && <p className="hint whitespace-pre-wrap">{e.notes}</p>}
      <div className="flex flex-wrap gap-x-4 gap-y-2 font-semibold">
        <button className="link" onClick={() => edit(e)}>Edit</button>
        {target.ship && <button className="link" onClick={() => setConfirm({ event: e, remove: true })}>Remove this ship</button>}
        <button className="text-red-800" onClick={() => setConfirm({ event: e, remove: false })}>Delete entire visit</button>
      </div>
    </article>)}
    {!data.events.length && <p>No visits on this page.</p>}
    <div className="flex justify-between">
      {data.offset > 0 && <button className="link" onClick={() => page(data.offset-10)}>Previous</button>}
      {data.more && <button className="link" onClick={() => page(data.offset+10)}>Next</button>}
    </div>
  </>;
}
