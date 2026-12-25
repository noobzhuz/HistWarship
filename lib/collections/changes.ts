import type { ActionState } from "./popup";

type MuseumUpdate = { account: string; siteId: string; museum: ActionState };
type Listener = (update?: MuseumUpdate) => void;

// The detail action can finish after Back has already restored the profile.
// A completed detail write supplies an opaque, account-bound version. Other
// changes still invalidate unconditionally. Nothing persists across documents.
let changed: string | true | undefined;
const listeners = new Set<Listener>();

export function collectionChanged(version?: string, update?: MuseumUpdate) {
  changed = version || true;
  for (const refresh of listeners) refresh(update);
}

// A map always reads on mount. Listen for late writes without consuming a
// pending profile refresh for the next Back navigation.
export function subscribeCollection(refresh: Listener) {
  listeners.add(refresh);
  return () => { listeners.delete(refresh); };
}

export function watchCollection(refresh: () => void, snapshot?: string) {
  function invalidate() {
    changed = undefined;
    refresh();
  }
  function restore(event: PageTransitionEvent) {
    if (event.persisted) invalidate();
  }
  const unsubscribe = subscribeCollection(invalidate);
  window.addEventListener("pageshow", restore);
  // Keep a matching signal for a subsequent Back to an older cached page.
  if (changed && changed !== snapshot) invalidate();
  return () => {
    unsubscribe();
    window.removeEventListener("pageshow", restore);
  };
}
