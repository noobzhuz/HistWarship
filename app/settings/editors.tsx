"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AvatarEditor } from "@/components/account/avatar-editor";
import { CoverPreview } from "@/components/account/cover-preview";
import type { Cover } from "@/lib/profile-cover";
import type { Privacy } from "@/lib/profile-settings";
import { publicName } from "@/lib/identity";
import { foldSearchText } from "@/lib/search-normalization";
import type { Settings } from "@/lib/collections/rules";
import { updateCollectionPrivacy, updateSettings } from "./actions";

type Draft = { displayName: string; bio: string; cover: string; position: number };
const textLink = "text-sm font-semibold text-sky-800 hover:underline";

function Editor({ title, username, section, dirty, reset, children, save = updateSettings }: {
  save?: typeof updateSettings; title: string; username: string; section: string; dirty: boolean; reset: () => void; children: React.ReactNode;
}) {
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>();
  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    function check(event: MouseEvent) {
      if (event.target instanceof Element && event.target.closest('a[href]:not([target="_blank"])') && !event.ctrlKey && !event.metaKey &&
          !window.confirm("Discard your unsaved changes?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", check, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", check, true);
    };
  }, [dirty]);

  return (
    <form aria-label={title} onChange={() => setFeedback(undefined)} onSubmit={async event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      setPending(true);
      try { setFeedback(await save(data)); }
      catch { setFeedback("Could not save. Check your connection and try again."); }
      finally { setPending(false); }
    }}>
      <input type="hidden" name="section" value={section}/>
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <h2 className="text-2xl font-bold">{title}</h2>
        {section !== "collections" && <Link className={textLink} href={"/u/" + username}>View profile →</Link>}
      </div>
      <fieldset disabled={pending} className="min-w-0">
        {children}
        <div className="mt-6 flex items-center gap-4 border-t border-slate-200 pt-5">
          <Button type="submit" disabled={!dirty || pending}>{pending ? "Saving…" : "Save changes"}</Button>
          <Button type="button" variant="ghost" onClick={() => { reset(); setFeedback(undefined); }}>Cancel</Button>
        </div>
      </fieldset>
      {feedback && <p className="mt-3 text-sm font-semibold text-red-700" role="alert">{feedback}</p>}
      {feedback === null && !dirty && <p role="status" className="mt-3 text-sm font-semibold text-emerald-800">Changes saved.</p>}
    </form>
  );
}

function Credit({ ship }: { ship: Cover }) {
  return <p className="mt-1 text-xs leading-4 text-slate-600 [overflow-wrap:anywhere]">
    <a href={ship.sourcePageUrl} target="_blank" rel="noreferrer" className="underline">{ship.creator}</a>
    {" · "}<a href={ship.licenseUrl} target="_blank" rel="noreferrer" className="underline">{ship.licenseName}</a>
    {" · Cropped preview"}
  </p>;
}

export function ProfileEditor({ formRevision, username, avatarUrl, revision, covers, initial, bioPublic, joined }: {
  formRevision: string; username: string; avatarUrl: string | null; revision: string; covers: Cover[]; initial: Draft; bioPublic: boolean; joined: string | null;
}) {
  const [draft, setDraft] = useState(initial);
  const [search, setSearch] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const ship = covers.find(item => item.id === draft.cover);
  const results = covers.filter(item => foldSearchText(item.name).includes(foldSearchText(search)));
  const change = (patch: Partial<Draft>) => setDraft(current => ({ ...current, ...patch }));
  function select(cover: string) {
    change({ cover, position: 50 });
    dialog.current?.close();
  }
  const length = Array.from(draft.bio.trim()).length;

  return (
    <Editor title="Edit profile" section="profile" username={username}
      dirty={JSON.stringify(initial) !== JSON.stringify(draft)} reset={() => setDraft(initial)}>
      <div className="mt-5 flex items-center justify-between gap-2">
        <h3 className="font-bold">Profile cover</h3>
        <div className="flex gap-3">
          {ship && <button type="button" className={textLink} onClick={() => select("")}>Remove</button>}
          <button className={textLink} type="button" onClick={() => { setSearch(""); dialog.current?.showModal(); }}>
            {ship ? "Change cover" : "Choose a ship"}
          </button>
        </div>
      </div>
      <input type="hidden" name="profileRevision" value={formRevision} />
      <input type="hidden" name="cover" value={draft.cover}/>
      <input type="hidden" name="position" value={draft.position}/>
      <CoverPreview avatarUrl={avatarUrl} name={publicName(draft.displayName)} username={username}
        bio={bioPublic ? draft.bio.trim() : null} joined={joined} cover={ship ?? null}
        y={draft.position} onPosition={position => change({ position })} />
      {ship && <div className="mt-3">
        <p className="text-sm font-bold">{ship.name}</p>
        <Credit ship={ship} />
        <label className="mt-1 block text-sm text-slate-600" htmlFor="position">Drag the photo or adjust vertical position · {draft.position}%</label>
        <div className="flex items-center gap-4">
          <input id="position" type="range" className="min-w-0 flex-1 accent-sky-800" min="0" max="100" value={draft.position} onChange={event => change({ position: event.target.valueAsNumber })}/>
          <button type="button" className={textLink} onClick={() => change({ position: 50 })}>Center</button>
        </div>
      </div>}
      <dialog aria-labelledby="cover-title" ref={dialog} className="fixed inset-0 m-auto max-h-[85dvh] w-[min(94vw,44rem)] rounded-2xl bg-white text-slate-950 backdrop:bg-slate-950/65">
        <div className="sticky top-0 z-10 bg-white p-5">
          <button type="button" aria-label="Close selector" className="float-right rounded p-1 hover:bg-slate-100" onClick={() => dialog.current?.close()}><X size={20}/></button>
          <h3 className="text-xl font-bold" id="cover-title">Choose a ship cover</h3>
          <div className="relative mt-4">
            <Search size={16} className="absolute top-3 left-3 text-slate-500"/>
            <Input aria-label="Search ships" className="pl-10" placeholder="Search ships" value={search} onChange={event => setSearch(event.target.value)}
              onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 px-5 pb-5 sm:grid-cols-3">
          {!results.length && <p className="col-span-full py-6 text-center text-sm">No matching photographs.</p>}
          {results.map(item => (
            <div key={item.id} className="min-w-0">
            <button type="button" aria-pressed={item.id === draft.cover} onClick={() => select(item.id)}
              className="w-full rounded-lg border border-slate-200 text-left text-sm font-bold hover:ring-2 hover:ring-sky-700 aria-pressed:ring-2 aria-pressed:ring-amber-500">
              <Image width={220} height={110} src={item.image} alt="" className="aspect-[2/1] w-full rounded-t-lg object-cover"/>
              <span className="block truncate p-2">{item.name}</span>
            </button>
            <Credit ship={item} />
            </div>
          ))}
        </div>
      </dialog>
      <AvatarEditor name={publicName(draft.displayName)} url={avatarUrl} revision={revision} />
      <div className="mt-6 max-w-xl space-y-5">
        <label className="block text-sm font-bold">Display name
          <Input name="displayName" required className="mt-2 bg-white font-normal" value={draft.displayName} onChange={event => change({ displayName: event.target.value })}/>
        </label>
        <div className="text-sm"><p className="font-bold">Username</p><p className="mt-1 break-all text-slate-600">@{username} · Cannot be changed</p></div>
        <div>
          <label className="text-sm font-bold" htmlFor="bio">Bio</label>
          <textarea rows={3} name="bio" id="bio" className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm" value={draft.bio} onChange={event => change({ bio: event.target.value })}/>
          <div className="flex justify-between text-xs text-slate-600"><span>{bioPublic ? "Public" : "Only me"} · Change in Privacy</span><span className={length > 300 ? "text-red-700" : ""}>{length}/300</span></div>
        </div>
      </div>
    </Editor>
  );
}

const controls = [
  ["bioPublic", "Bio", "Show your introduction in the profile banner."],
  ["joinDatePublic", "Joined date", "Show only the month and year you joined."],
  ["postListPublic", "Posts", "List your published discussions and trip reports on your profile."],
  ["commentListPublic", "Comments", "List your published comments and replies on your profile."],
] as const;

export function PrivacyEditor({ formRevision, username, initial }: { formRevision: string; username: string; initial: Privacy }) {
  const [draft, setDraft] = useState(initial);
  return (
    <Editor title="Privacy" username={username} section="privacy" reset={() => setDraft(initial)}
      dirty={controls.some(([key]) => draft[key] !== initial[key])}>
      <input type="hidden" name="profileRevision" value={formRevision} />
      <p className="my-5 rounded-lg bg-sky-50 p-4 text-sm leading-6 text-sky-950">Choose what visitors see on your profile. Posts and comments remain visible in Community even if you hide their listings here.</p>
      <div className="divide-y divide-slate-200">
        {controls.map(([key, title, hint]) => (
          <PrivacyRow key={key} id={key} title={title} hint={hint} value={draft[key]}
            change={value => setDraft({ ...draft, [key]: value })}/>
        ))}
      </div>
    </Editor>
  );
}

function PrivacyRow({ id, title, hint, value, change, disabled }: {
  id: string; title: string; hint: string; value: boolean; change: (value: boolean) => void; disabled?: boolean;
}) {
  return <div className="flex items-center justify-between gap-3 py-5">
    <div className="min-w-0"><label className="font-bold" htmlFor={id}>{title}</label>
      <p className="mt-1 text-sm text-slate-600">{hint}</p></div>
    <select name={id} id={id} disabled={disabled} aria-describedby={disabled ? "visited-private" : undefined}
      className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
      value={value ? "public" : "private"} onChange={event => change(event.target.value === "public")}>
      <option value="public">Public</option><option value="private">Only me</option>
    </select>
  </div>;
}

const collectionControls = [
  ["mapPublic", "Personal map", "Show a map on your profile. Only public Favorites, Want to visit and Visited markers appear."],
  ["favoritesPublic", "Favorites", "Show your favorite ships and museums."],
  ["wantToVisitPublic", "Want to visit", "Show ships and museums you want to visit."],
  ["visitedPublic", "Visited", "Show visited ships and museums. Each counts once, even after repeat visits."],
  ["visitDatesPublic", "Visit dates", "Show known visit dates, including the latest date on each card."],
  ["visitHistoryPublic", "Visit history", "Share individual visits, repeat counts and totals. Without dates, visits are listed by museum name."],
] as const;

export function CollectionPrivacyEditor({ username, initial, revision }: {
  username: string; initial: Settings; revision: string;
}) {
  const [pending, setPending] = useState<{ values: Settings; revision: string }>();
  const draft = pending?.values ?? initial;
  function change(key: keyof Settings, value: boolean) {
    const values = { ...draft, [key]: value };
    if (!values.visitedPublic) {
      values.visitDatesPublic = initial.visitDatesPublic;
      values.visitHistoryPublic = initial.visitHistoryPublic;
    }
    setPending(collectionControls.some(([k]) => values[k] !== initial[k])
      ? { values, revision: pending?.revision ?? revision } : undefined);
  }
  return <Editor title="Collections & Visits" username={username} section="collections"
    dirty={!!pending} reset={() => setPending(undefined)} save={async () => {
      if (!pending) return null;
      const error = await updateCollectionPrivacy(pending.revision, pending.values);
      if (!error) setPending(undefined);
      return error;
    }}>
    <p className="my-5 rounded-lg bg-sky-50 p-4 text-sm leading-6 text-sky-950">
      Choose what visitors can see on your profile. Your personal visit notes are always private.
    </p>
    <div className="divide-y divide-slate-200">
      {collectionControls.map(([key, title, hint]) => <div key={key}>
        {key === "visitDatesPublic" && !draft.visitedPublic &&
          <p id="visited-private" className="mt-4 rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
            Dates and history stay private until you make Visited public. Your saved choices are kept.
          </p>}
        <PrivacyRow id={key} title={title} hint={hint} value={draft[key]}
          disabled={!draft.visitedPublic && (key === "visitDatesPublic" || key === "visitHistoryPublic")}
          change={value => change(key, value)}/>
      </div>)}
    </div>
  </Editor>;
}
