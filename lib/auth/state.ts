import { cookies } from "next/headers";
import { open, seal, type Flow } from "./flow";

function secure() {
  return process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ?? false;
}
function name() {
  return secure() ? "__Host-we-auth" : "we-auth";
}
export async function readFlow() {
  return open((await cookies()).get(name())?.value);
}
export async function writeFlow(flow: Flow | null) {
  (await cookies()).set(name(), flow ? seal(flow) : "", {
    httpOnly: true, secure: secure(), sameSite: "lax", path: "/",
    maxAge: flow ? Math.max(0, Math.ceil((flow.expires - Date.now()) / 1000)) : 0,
  });
}
