"use client";

import {
  startTransition,
  useActionState,
  useState,
  type FormEvent,
  type FormEventHandler,
} from "react";

import { editComment } from "@/app/community/posts/[id]/comments/actions";
import { useCommentActionCompletion } from "@/app/community/posts/[id]/comments/use-comment-action-completion";
import { Button } from "@/components/ui/button";
import type { ManageCommentState } from "@/lib/community-comments/mutations";

const initialState: ManageCommentState = {
  message: null,
  fieldErrors: {},
};

type EditCommentFormProps = {
  postId: string;
  commentId: string;
  initialBody: string;
  onCancel: () => void;
};

type EditCommentFormViewProps = {
  body: string;
  commentId: string;
  isPending: boolean;
  state: ManageCommentState;
  onBodyChange: (body: string) => void;
  onCancel: () => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
};

export function EditCommentFormView({
  body,
  commentId,
  isPending,
  state,
  onBodyChange,
  onCancel,
  onSubmit,
}: EditCommentFormViewProps) {
  const fieldId = `edit-comment-${commentId}`;

  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-3 border-l-2 border-sky-100 pl-4">
      {state.message && (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-800">
          {state.message}
        </p>
      )}

      <fieldset disabled={isPending} className="space-y-3 disabled:opacity-75">
        <div>
          <label htmlFor={fieldId} className="text-sm font-bold text-slate-800">
            Edit comment
          </label>
          <textarea
            id={fieldId}
            name="body"
            rows={5}
            minLength={1}
            maxLength={2_000}
            required
            value={body}
            onChange={(event) => onBodyChange(event.target.value)}
            aria-invalid={Boolean(state.fieldErrors.body)}
            aria-describedby={state.fieldErrors.body ? `${fieldId}-error` : `${fieldId}-help`}
            className="mt-2 w-full rounded-3xl border border-slate-300 bg-white px-5 py-4 text-base leading-7 text-slate-950 outline-none focus:border-sky-700 focus:ring-2 focus:ring-sky-200"
          />
          {state.fieldErrors.body ? (
            <p id={`${fieldId}-error`} className="mt-2 text-sm font-semibold text-red-700">
              {state.fieldErrors.body}
            </p>
          ) : (
            <p id={`${fieldId}-help`} className="mt-2 text-sm text-slate-500">
              1–2,000 characters. Plain text only.
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving…" : "Save changes"}
          </Button>
          <Button type="button" variant="ghost" disabled={isPending} onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </fieldset>
    </form>
  );
}

export function EditCommentForm({
  postId,
  commentId,
  initialBody,
  onCancel,
}: EditCommentFormProps) {
  const edit = editComment.bind(null, postId, commentId);
  const [state, formAction, isPending] = useActionState(edit, initialState);
  const [body, setBody] = useState(initialBody);
  const isRefreshing = useCommentActionCompletion(state.completion, onCancel);
  const isBusy = isPending || isRefreshing;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(() => {
      formAction(formData);
    });
  };

  return (
    <EditCommentFormView
      body={body}
      commentId={commentId}
      isPending={isBusy}
      state={state}
      onBodyChange={setBody}
      onCancel={onCancel}
      onSubmit={handleSubmit}
    />
  );
}
