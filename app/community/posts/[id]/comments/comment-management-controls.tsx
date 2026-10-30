"use client";

import {
  startTransition,
  useActionState,
  useState,
  type FormEvent,
  type FormEventHandler,
} from "react";

import { deleteComment } from "@/app/community/posts/[id]/comments/actions";
import { EditCommentForm } from "@/app/community/posts/[id]/comments/edit-comment-form";
import { useCommentActionCompletion } from "@/app/community/posts/[id]/comments/use-comment-action-completion";
import { Button } from "@/components/ui/button";
import type { ManageCommentState } from "@/lib/community-comments/mutations";

const initialState: ManageCommentState = {
  message: null,
  fieldErrors: {},
};

type DeleteCommentConfirmationProps = {
  postId: string;
  commentId: string;
  onCancel: () => void;
};

type DeleteCommentConfirmationViewProps = {
  isPending: boolean;
  state: ManageCommentState;
  onCancel: () => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
};

export function DeleteCommentConfirmationView({
  isPending,
  state,
  onCancel,
  onSubmit,
}: DeleteCommentConfirmationViewProps) {
  return (
    <form onSubmit={onSubmit} className="mt-3 rounded-2xl border border-red-200 bg-red-50 p-4">
      <p className="text-sm font-semibold text-red-900">
        Delete this comment? This cannot be undone.
      </p>
      {state.message && (
        <p role="alert" className="mt-2 text-sm font-semibold text-red-800">
          {state.message}
        </p>
      )}
      <fieldset disabled={isPending} className="mt-3 flex flex-wrap gap-2 disabled:opacity-75">
        <Button type="submit" variant="outline" className="border-red-300 text-red-800 hover:bg-red-100">
          {isPending ? "Deleting…" : "Confirm delete"}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </fieldset>
    </form>
  );
}

function DeleteCommentConfirmation({
  postId,
  commentId,
  onCancel,
}: DeleteCommentConfirmationProps) {
  const remove = deleteComment.bind(null, postId, commentId);
  const [state, formAction, isPending] = useActionState(remove, initialState);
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
    <DeleteCommentConfirmationView
      isPending={isBusy}
      state={state}
      onCancel={onCancel}
      onSubmit={handleSubmit}
    />
  );
}

type CommentManagementControlsProps = {
  postId: string;
  commentId: string;
  initialBody: string;
};

export function CommentManagementControls({
  postId,
  commentId,
  initialBody,
}: CommentManagementControlsProps) {
  const [mode, setMode] = useState<"idle" | "edit" | "delete">("idle");

  if (mode === "edit") {
    return (
      <EditCommentForm
        postId={postId}
        commentId={commentId}
        initialBody={initialBody}
        onCancel={() => setMode("idle")}
      />
    );
  }

  if (mode === "delete") {
    return (
      <DeleteCommentConfirmation
        postId={postId}
        commentId={commentId}
        onCancel={() => setMode("idle")}
      />
    );
  }

  return (
    <div className="mt-3 flex flex-wrap gap-1" aria-label="Manage your comment">
      <Button
        type="button"
        variant="ghost"
        className="h-8 px-3 text-xs"
        onClick={() => setMode("edit")}
      >
        Edit
      </Button>
      <Button
        type="button"
        variant="ghost"
        className="h-8 px-3 text-xs text-red-700 hover:bg-red-50"
        onClick={() => setMode("delete")}
      >
        Delete
      </Button>
    </div>
  );
}
