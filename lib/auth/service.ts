import { createClient, type Session, type User } from "@supabase/supabase-js";
import { verified, type Challenge, type Proof } from "./flow";

// Neither the normal SSR cookie nor the current browser account participate in
// these exchanges. A new instance per request also isolates concurrent users.
export function isolatedAuth() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: async (url, init) => {
      try {
        return await fetch(url, { ...init, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(12000) });
      } catch {
        return Response.json({ message: "Authentication unavailable" }, { status: 408 });
      }
    } },
  }).auth;
}

type Auth = ReturnType<typeof isolatedAuth>;

export async function sendCode(auth: Auth, flow: Challenge) {
  const result = flow.purpose === "recover" || flow.purpose === "settings"
    ? await auth.resetPasswordForEmail(flow.email)
    : await auth.signInWithOtp({ email: flow.email, options: { shouldCreateUser: flow.purpose === "register" } });
  // Conceal unknown addresses, suppression and per-address rate limits.
  return !result.error || (result.error.status !== undefined && result.error.status < 500 && result.error.status !== 408);
}

export async function authenticate(auth: Auth, email: string, credential: string, flow?: Challenge) {
  const result = flow
    ? await auth.verifyOtp({
        email, token: credential,
        type: flow.purpose === "recover" || flow.purpose === "settings" ? "recovery" : "email",
      })
    : await auth.signInWithPassword({ email, password: credential });
  const session = result.data.session;
  if (result.error || !session) return null;
  const { data: { user }, error } = await auth.getUser(session.access_token);
  if (error || !verified(user, email) || user.id !== session.user.id || (flow?.owner && flow.owner !== user.id)) {
    await auth.signOut({ scope: "local" });
    return null;
  }
  return { session, user };
}

export async function changePassword(auth: Auth, proof: Proof, password: string) {
  if (proof.expires <= Date.now() || proof.purpose === "login") return null;
  // Check the exact grant with Auth before loading it. A previous successful
  // reset revokes this session, even if a copy of the flow cookie survived.
  const { data: { user }, error } = await auth.getUser(proof.tokens.access_token);
  if (error || !verified(user, proof.email) || user.id !== proof.owner) return null;
  const loaded = await auth.setSession(proof.tokens);
  if (loaded.error || loaded.data.user?.id !== proof.owner) return null;
  const updated = await auth.updateUser({ password });
  if (updated.error) {
    return updated.error.code === "weak_password" || updated.error.code === "same_password" ? "weak" : null;
  }
  if (updated.data.user?.id !== proof.owner || !verified(updated.data.user, proof.email)) return null;
  const revoked = await auth.signOut({ scope: proof.purpose === "settings" ? "local" : "global" });
  return revoked.error ? "revoke" : "changed";
}

// A password attached to an externally pre-created Auth record must never be
// sufficient to enroll that UUID in the application.
export async function passwordSignIn(auth: Auth, email: string, password: string, enrolled: (id: string) => Promise<boolean>) {
  const result = await authenticate(auth, email, password);
  if (!result) return null;
  if (await enrolled(result.user.id)) return result;
  await auth.signOut({ scope: "local" });
  return null;
}

export async function publishSession(
  user: User, session: Session, provision: (id: string) => Promise<unknown>,
  publish: (session: Session) => Promise<boolean>,
) {
  if (!verified(user) || session.user.id !== user.id) return false;
  await provision(user.id);
  return publish(session);
}
