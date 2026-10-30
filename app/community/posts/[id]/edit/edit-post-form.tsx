"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent } from "react";

import {
  updateDiscussion,
  type UpdateDiscussionState,
} from "@/app/community/posts/[id]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CommunityPostTargetOptions } from "@/lib/community-data";

const initialState: UpdateDiscussionState = {
  message: null,
  fieldErrors: {},
};

type EditPostFormProps = {
  postId: string;
  initialTitle: string;
  initialBody: string;
  initialTarget: string;
  targets: CommunityPostTargetOptions;
};

export function EditPostForm({
  postId,
  initialTitle,
  initialBody,
  initialTarget,
  targets,
}: EditPostFormProps) {
  const updatePost = updateDiscussion.bind(null, postId);
  const [state, formAction, isPending] = useActionState(updatePost, initialState);
  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState(initialBody);
  const [target, setTarget] = useState(initialTarget);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(() => {
      formAction(formData);
    });
  };

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-7">
      {state.message && (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
          {state.message}
        </p>
      )}

      <fieldset disabled={isPending} className="space-y-7 disabled:opacity-75">
        <div>
          <label htmlFor="title" className="text-sm font-bold text-slate-800">
            Title
          </label>
          <Input
            id="title"
            name="title"
            type="text"
            minLength={5}
            maxLength={120}
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            aria-invalid={Boolean(state.fieldErrors.title)}
            aria-describedby={state.fieldErrors.title ? "title-error" : "title-help"}
            className="mt-2"
          />
          {state.fieldErrors.title ? (
            <p id="title-error" className="mt-2 text-sm font-semibold text-red-700">
              {state.fieldErrors.title}
            </p>
          ) : (
            <p id="title-help" className="mt-2 text-sm text-slate-500">
              5–120 characters.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="body" className="text-sm font-bold text-slate-800">
            Discussion
          </label>
          <textarea
            id="body"
            name="body"
            rows={12}
            minLength={20}
            maxLength={10_000}
            required
            value={body}
            onChange={(event) => setBody(event.target.value)}
            aria-invalid={Boolean(state.fieldErrors.body)}
            aria-describedby={state.fieldErrors.body ? "body-error" : "body-help"}
            className="mt-2 w-full rounded-3xl border border-slate-300 bg-white px-5 py-4 text-base leading-7 text-slate-950 outline-none placeholder:text-slate-500 focus:border-sky-700 focus:ring-2 focus:ring-sky-200"
          />
          {state.fieldErrors.body ? (
            <p id="body-error" className="mt-2 text-sm font-semibold text-red-700">
              {state.fieldErrors.body}
            </p>
          ) : (
            <p id="body-help" className="mt-2 text-sm text-slate-500">
              20–10,000 characters. Plain text only; paragraphs will be preserved.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="target" className="text-sm font-bold text-slate-800">
            Related ship or museum site
          </label>
          <select
            id="target"
            name="target"
            value={target}
            onChange={(event) => setTarget(event.target.value)}
            aria-invalid={Boolean(state.fieldErrors.target)}
            aria-describedby={state.fieldErrors.target ? "target-error" : "target-help"}
            className="mt-2 h-12 w-full rounded-full border border-slate-300 bg-white px-5 text-base text-slate-950 outline-none focus:border-sky-700 focus:ring-2 focus:ring-sky-200"
          >
            <option value="">General discussion</option>
            {targets.ships.length > 0 && (
              <optgroup label="Ships">
                {targets.ships.map((ship) => (
                  <option key={ship.id} value={`ship:${ship.id}`}>
                    {ship.label}
                  </option>
                ))}
              </optgroup>
            )}
            {targets.sites.length > 0 && (
              <optgroup label="Museum sites">
                {targets.sites.map((site) => (
                  <option key={site.id} value={`site:${site.id}`}>
                    {site.label}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          {state.fieldErrors.target ? (
            <p id="target-error" className="mt-2 text-sm font-semibold text-red-700">
              {state.fieldErrors.target}
            </p>
          ) : (
            <p id="target-help" className="mt-2 text-sm text-slate-500">
              Optional. Choose one related place, or leave this as a general discussion.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="lg" disabled={isPending}>
            {isPending ? "Saving…" : "Save changes"}
          </Button>
          <Button asChild type="button" variant="outline" size="lg">
            <Link href={`/community/posts/${postId}`}>Cancel</Link>
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
