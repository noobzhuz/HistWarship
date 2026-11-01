"use client";

import { useEffect } from "react";

const anchorClassName = "comment-anchor-target";
const highlightClassName = "comment-target-highlight";

export function getCommentTargetId(hash: string) {
  if (!hash.startsWith("#comment-")) return null;

  try {
    const id = decodeURIComponent(hash.slice(1));

    return id.startsWith("comment-") ? id : null;
  } catch {
    return null;
  }
}

export function CommentTargetHighlighter() {
  useEffect(() => {
    let activeTarget: HTMLElement | null = null;
    let animationFrame: number | null = null;
    let removalTimer: number | null = null;

    const clearHighlight = () => {
      if (animationFrame !== null) window.cancelAnimationFrame(animationFrame);
      if (removalTimer !== null) window.clearTimeout(removalTimer);
      activeTarget?.classList.remove(highlightClassName);
      activeTarget = null;
      animationFrame = null;
      removalTimer = null;
    };

    const highlightCurrentTarget = () => {
      clearHighlight();

      const targetId = getCommentTargetId(window.location.hash);
      if (!targetId) return;

      const target = document.getElementById(targetId);
      if (!(target instanceof HTMLElement) || !target.classList.contains(anchorClassName)) return;

      activeTarget = target;
      target.classList.remove(highlightClassName);
      void target.offsetWidth;

      animationFrame = window.requestAnimationFrame(() => {
        target.classList.add(highlightClassName);
        animationFrame = null;
        removalTimer = window.setTimeout(() => {
          target.classList.remove(highlightClassName);
          if (activeTarget === target) activeTarget = null;
          removalTimer = null;
        }, 5_200);
      });
    };

    highlightCurrentTarget();
    window.addEventListener("hashchange", highlightCurrentTarget);
    window.addEventListener("pageshow", highlightCurrentTarget);

    return () => {
      window.removeEventListener("hashchange", highlightCurrentTarget);
      window.removeEventListener("pageshow", highlightCurrentTarget);
      clearHighlight();
    };
  }, []);

  return null;
}
