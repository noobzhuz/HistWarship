"use client";

import { useRef, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { collectionChanged } from "@/lib/collections/changes";
import type { Personal } from "@/lib/collections/profile";
import type { Command } from "@/lib/collections/write";
import { ConfirmVisitRemoval, Modal, VisitEditor, type Prompt } from "./visits";

type Editor = NonNullable<NonNullable<Personal["timeline"]>["events"][number]["editor"]>;

export function TimelineActions({ editor }: { editor: Editor }) {
  const { entry, site, moved, version, account } = editor;
  const [panel, setPanel] = useState<"edit" | "delete">();
  const [prompt, setPrompt] = useState<Prompt>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  function close() {
    setPanel(undefined);
    setPrompt(undefined);
    setError("");
  }
  async function send(command: Command) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/account/collection", {
        method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account, version, siteId: site.id, command }),
      });
      if (response.status === 401) return location.reload();
      if (response.status === 409) {
        close();
        setError("Visits changed. Refreshing the list. Review the visit before trying again.");
        collectionChanged();
        return;
      }
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (result.status === "state") {
        close();
        collectionChanged();
      } else if (result.status === "choose" || result.status === "review") {
        setPrompt(result);
      } else throw new Error();
    } catch {
      setError("Couldn’t confirm this change. Refresh and check your visits before trying again.");
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }

  return <div className="collection-ui">
    <div className="flex gap-4 text-xs font-bold">
      <button className="flex items-center gap-1 py-1 text-sky-800 hover:underline" onClick={() => setPanel("edit")}>
        <Pencil size={13} aria-hidden />Edit
      </button>
      <button className="flex items-center gap-1 py-1 text-red-800 hover:underline" onClick={() => setPanel("delete")}>
        <Trash2 size={13} aria-hidden />Delete
      </button>
    </div>
    {!panel && error && <p role="alert">{error}</p>}
    {panel && <Modal title={panel === "edit" ? "Edit visit" : "Delete visit"} name={site.name} close={close} busy={busy}>
      {error && <p className="text-red-800" role="alert">{error}</p>}
      {panel === "edit" ? <VisitEditor target={{ site }} entry={entry} prompt={prompt} send={send}
        clearPrompt={() => setPrompt(undefined)} cancel={close}
        history={{ sites: [site], moved, events: [entry], offset: 0, more: false, version }} /> :
        <ConfirmVisitRemoval event={entry} siteName={site.name} remove={false} send={send} cancel={close} />}
    </Modal>}
  </div>;
}
