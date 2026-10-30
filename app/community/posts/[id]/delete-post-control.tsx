"use client";

import { useActionState, useState } from "react";

import {
  deleteDiscussion,
  type DeleteDiscussionState,
} from "@/app/community/posts/[id]/actions";
import { Button } from "@/components/ui/button";

const initialState: DeleteDiscussionState = {
  message: null,
};

export function DeletePostControl({ postId }: { postId: string }) {
  const deletePost = deleteDiscussion.bind(null, postId);
  const [state, formAction, isPending] = useActionState(deletePost, initialState);
  const [isConfirming, setIsConfirming] = useState(false);

  if (!isConfirming) {
    return (
      <Button
        type="button"
        variant="outline"
        className="border-red-200 text-red-700 hover:bg-red-50"
        onClick={() => setIsConfirming(true)}
      >
        Delete discussion
      </Button>
    );
  }

  return (
    <div className="w-full rounded-2xl border border-red-200 bg-red-50 p-4 sm:max-w-xl">
      <p className="text-sm font-bold text-red-900">
        Delete this discussion? It will no longer be publicly visible. You won&apos;t be able to restore it from the website.
      </p>
      {state.message && (
        <p role="alert" className="mt-3 text-sm font-semibold text-red-800">
          {state.message}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <form action={formAction}>
          <Button type="submit" disabled={isPending} className="bg-red-700 text-white hover:bg-red-600">
            {isPending ? "Deleting…" : "Confirm deletion"}
          </Button>
        </form>
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={() => setIsConfirming(false)}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
