import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { subscribeCollection } from "@/lib/collections/changes";
import type { MapMarks } from "@/lib/collections/states";

const empty: MapMarks = {};

// Next can remount the same server props on Back without contacting the server.
// Remember identity only, so discarded pages and their marks can be collected.
const presented = new WeakSet<MapMarks>();

// Start alongside the lazy Leaflet import. Never retain a previous viewer's
// overlay while Next restores a page or another tab changes the session.
export function useMapMarks(account: string, shared?: MapMarks) {
  const router = useRouter();
  const [stale, setStale] = useState(() => shared && presented.has(shared) ? shared : undefined);
  const rechecking = !!shared && stale === shared;

  useEffect(() => {
    if (shared) presented.add(shared);
    if (rechecking && !document.hidden) router.refresh();
  }, [shared, rechecking, router]);
  const [snapshot, setSnapshot] = useState<{ account: string; marks: MapMarks; failed?: boolean }>();

  useEffect(() => {
    let current: AbortController | undefined;
    function clear() {
      current?.abort();
      setSnapshot(undefined);
    }
    async function refresh() {
      clear();
      if (shared || !account || document.hidden) return;
      current = new AbortController();
      const { signal } = current;
      try {
        const response = await fetch("/api/account/collection/map", {
          cache: "no-store", headers: { "X-Map-Account": account }, signal,
        });
        if (signal.aborted) return;
        if (response.status === 401) router.refresh();
        if (!response.ok) throw new Error();
        const marks: MapMarks = await response.json();
        if (!signal.aborted) setSnapshot({ account, marks });
      } catch {
        if (!signal.aborted) setSnapshot({ account, marks: empty, failed: true });
      }
    }
    function restore() {
      if (shared) {
        // Also hide a persisted document until a fresh server snapshot arrives.
        setStale(shared);
        if (rechecking && !document.hidden) router.refresh();
        return;
      }
      if (!account && /(?:^|;\s*)sb-[^=;]+-auth-token(?:\.\d+)?=/.test(document.cookie)) {
        router.refresh();
      } else {
        void refresh();
      }
    }
    function onSessionChange(event: CookieChangeEvent) {
      if ([...event.changed, ...event.deleted].some(c => c.name?.includes("-auth-token"))) restore();
    }
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) restore();
    }
    void refresh();
    const unsubscribe = shared ? undefined : subscribeCollection(update => {
      if (!update) return void refresh();
      if (update.account !== account || document.hidden) return;
      const { siteId, museum } = update;
      setSnapshot(previous => {
        if (!previous || previous.account !== account || previous.failed) return previous;
        const marks = { ...previous.marks };
        if (museum.favorite || museum.want || museum.visits) {
          marks[siteId] = {
            favorite: museum.favorite || undefined, want: museum.want || undefined,
            visited: museum.visits ? true : undefined,
          };
        } else delete marks[siteId];
        return { account, marks };
      });
    });
    window.cookieStore?.addEventListener("change", onSessionChange);
    document.addEventListener("visibilitychange", restore);
    window.addEventListener("pagehide", clear);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      current?.abort();
      unsubscribe?.();
      window.cookieStore?.removeEventListener("change", onSessionChange);
      document.removeEventListener("visibilitychange", restore);
      window.removeEventListener("pagehide", clear);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [account, router, shared, rechecking]);

  const current = snapshot?.account === account ? snapshot : undefined;
  return {
    rechecking,
    marks: shared ?? current?.marks ?? empty,
    status: !account ? "guest" : !current ? "loading" : current.failed ? "error" : "ready",
  } as const;
}
