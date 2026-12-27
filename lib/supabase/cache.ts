// Server Actions cannot set response headers directly. Middleware covers all
// action POSTs (including logout) and every request carrying an Auth session.
export function needsPrivateResponse(method: string, pathname: string, cookies: { name: string }[]) {
  return (method !== "GET" && method !== "HEAD") ||
    /^\/(?:auth|account|settings|u|api\/account)(?:\/|$)/.test(pathname) ||
    cookies.some(({ name }) => name.startsWith("sb-"));
}

export function protectResponse(headers: Headers, supplied: Record<string, string> = {}) {
  headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate, max-age=0");
  headers.set("Expires", "0");
  headers.set("Pragma", "no-cache");
  for (const [name, value] of Object.entries(supplied)) {
    if (/^(cache-control|expires|pragma)$/i.test(name)) headers.set(name, value);
  }
}
