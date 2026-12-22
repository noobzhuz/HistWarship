"use client";
import { AuthorIdentity } from "@/components/community/author-identity";


import { startTransition, useActionState, useState, type FormEvent } from "react";

import {
  createReply,
  createTopLevelComment,
} from "@/app/community/posts/[id]/comments/actions";
import { useCommentActionCompletion } from "@/app/community/posts/[id]/comments/use-comment-action-completion";
import { Button } from "@/components/ui/button";
import type { CreateCommentState } from "@/lib/community-comments/mutations";

const initialState: CreateCommentState = {
  message: null,
  fieldErrors: {},
};

type CommentFormProps = {
  postId: string;
  authorName: string;
  authorUsername?: string | null;
  avatarUrl?: string | null;
  parentId?: string;
};

export function CommentForm({ postId, authorName, authorUsername, avatarUrl, parentId }: CommentFormProps) {
  const createComment = parentId
    ? createReply.bind(null, postId, parentId)
    : createTopLevelComment.bind(null, postId);
  const [state, formAction, isPending] = useActionState(createComment, initialState);
  const [body, setBody] = useState("");
  const [isOpen, setIsOpen] = useState(!parentId);
  const isRefreshing = useCommentActionCompletion(state.completion, () => {
    setBody("");
    if (parentId) setIsOpen(false);
  });
  const isBusy = isPending || isRefreshing;
  const fieldId = parentId ? `comment-reply-${parentId}` : "comment-body";

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(() => {
      formAction(formData);
    });
  };

  if (!isOpen) {
    return (
      <Button
        type="button"
        variant="ghost"
        className="h-8 px-3 text-sm"
        onClick={() => setIsOpen(true)}
      >
        Reply
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={parentId ? "mt-3 space-y-3 border-l-2 border-sky-100 pl-4" : "mt-6 space-y-4"}>
      {state.message && (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
          {state.message}
        </p>
      )}

      <fieldset disabled={isBusy} className="space-y-4 disabled:opacity-75">
        <div>
          <label htmlFor={fieldId} className="text-sm font-bold text-slate-800">
            {parentId ? "Write a reply" : "Add a comment"}
          </label>
          <textarea
            id={fieldId}
            name="body"
            rows={5}
            minLength={1}
            maxLength={2_000}
            required
            value={body}
            onChange={(event) => setBody(event.target.value)}
            aria-invalid={Boolean(state.fieldErrors.body)}
            aria-describedby={state.fieldErrors.body ? `${fieldId}-error` : `${fieldId}-help`}
            className="mt-2 w-full rounded-3xl border border-slate-300 bg-white px-5 py-4 text-base leading-7 text-slate-950 outline-none placeholder:text-slate-500 focus:border-sky-700 focus:ring-2 focus:ring-sky-200"
            placeholder="Share a helpful thought, question, or visit note."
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

        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={isBusy}>
            {isBusy ? "Posting…" : parentId ? "Post reply" : "Post comment"}
          </Button>
          {parentId && (
            <Button type="button" variant="ghost" disabled={isBusy} onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
          )}
          <p className="text-sm text-slate-500">
            Commenting as <AuthorIdentity author={{ authorName, avatarUrl: avatarUrl ?? null, authorUsername: authorUsername ?? null }} />
          </p>
        </div>
      </fieldset>
    </form>
  );
}
