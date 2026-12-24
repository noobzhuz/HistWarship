// The detail action can finish after Back has already restored the profile.
// A completed detail write supplies an opaque, account-bound version. Other
// changes still invalidate unconditionally. Nothing persists across documents.
let changed: string | true | undefined;
const listeners = new Set<() => void>();

export function collectionChanged(version?: string) {
  changed = version || true;
  for (const refresh of listeners) refresh();
}

export function watchCollection(refresh: () => void, snapshot?: string) {
  function invalidate() {
    changed = undefined;
    refresh();
  }
  function restore(event: PageTransitionEvent) {
    if (event.persisted) invalidate();
  }
  listeners.add(invalidate);
  window.addEventListener("pageshow", restore);
  // Keep a matching signal for a subsequent Back to an older cached page.
  if (changed && changed !== snapshot) invalidate();
  return () => {
    listeners.delete(invalidate);
    window.removeEventListener("pageshow", restore);
  };
}
