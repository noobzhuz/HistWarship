"use client";

import { useId, useRef, useState, useTransition } from "react";
import { moderateContent } from "@/app/community/moderation-actions";
import { Button } from "@/components/ui/button";
import type { ModerationRequest } from "@/lib/moderation";

export function ModerationControl({ label, ...input }: ModerationRequest & { label: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const restore = input.action === "RESTORE";
  const verb = restore ? "Restore" : "Remove";
  const explanation = restore ? "This content will become public again."
    : input.commentId === null ? "This post and its conversation will be hidden until restored."
    : label === "comment" ? "This comment will be hidden. Published replies will stay visible."
    : "This reply will be hidden until restored.";

  return (
    <div className="mt-3">
      <Button type="button" variant="outline" className={restore ? "text-sky-900" : "text-red-700"}
        onClick={() => { setError(null); dialog.current?.showModal(); }}>
        {verb} {label}
      </Button>
      <dialog ref={dialog} aria-labelledby={title} onCancel={event => { if (pending) event.preventDefault(); }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/50">
        <h2 id={title} className="text-lg font-bold">{verb} this {label} as administrator?</h2>
        <p className="my-4 text-sm leading-6 text-slate-700">{explanation}</p>
        {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" disabled={pending} onClick={() => dialog.current?.close()}>Cancel</Button>
          <Button type="button" variant={restore ? "default" : "destructive"} disabled={pending}
            onClick={() => start(async () => {
              const message = await moderateContent(input);
              setError(message);
              if (!message) dialog.current?.close();
            })}>
            {pending ? "Saving..." : `Confirm ${restore ? "restoration" : "removal"}`}
          </Button>
        </div>
      </dialog>
    </div>
  );
}
