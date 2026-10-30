"use client";

import { useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";

import type { CreateCommentState } from "@/lib/community-comments/mutations";

type Completion = CreateCommentState["completion"];

export function useCommentActionCompletion(
  completion: Completion,
  onRefreshed?: () => void,
) {
  const router = useRouter();
  const [isRefreshing, startRefreshing] = useTransition();
  const handledCompletionId = useRef<string | null>(null);
  const completedRefresh = useRef(false);
  const onRefreshedRef = useRef(onRefreshed);
  onRefreshedRef.current = onRefreshed;

  useEffect(() => {
    if (!completion || handledCompletionId.current === completion.id) return;

    handledCompletionId.current = completion.id;

    const url = new URL(window.location.href);
    url.searchParams.set("comment", completion.kind);
    url.hash = "comments";
    window.history.replaceState(window.history.state, "", url);

    startRefreshing(() => {
      router.refresh();
    });
  }, [completion, router]);

  useEffect(() => {
    if (isRefreshing) {
      completedRefresh.current = true;
      return;
    }

    if (!completedRefresh.current) return;

    completedRefresh.current = false;
    onRefreshedRef.current?.();
    document.getElementById("comments")?.scrollIntoView({ block: "start" });
  }, [isRefreshing]);

  return isRefreshing;
}
