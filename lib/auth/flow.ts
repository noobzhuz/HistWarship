import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import type { Session, User } from "@supabase/supabase-js";

export type Purpose = "login" | "register" | "recover" | "settings";
type Common = {
  purpose: Purpose;
  id: string;
  email: string;
  owner: string | null;
  next: string;
  expires: number;
};
export type Challenge = Common & {
  step: "code";
  sent: number;
  attempts: number;
};
export type Proof = Common & {
  step: "password";
  owner: string;
  tokens: Pick<Session, "access_token" | "refresh_token">;
};
export type Flow = Challenge | Proof;

export const cooldown = 60_000;
export const maxAttempts = 5;
export function challenge(purpose: Purpose, email: string, owner: string | null, next: string, now = Date.now()): Challenge {
  return {
    purpose, email, owner, next, step: "code", attempts: 0,
    id: randomBytes(16).toString("hex"), sent: now, expires: now + 600_000,
  };
}

export function verified(user: User | null, email?: string): user is User & { email: string } {
  return !!user?.id && !user.is_anonymous && !!user.email && !!user.email_confirmed_at &&
    (!email || user.email.toLowerCase() === email.toLowerCase());
}

export function matchesOwner(flow: Flow, current: string | null) {
  return flow.purpose === "settings" ? !!current && flow.owner === current : !current;
}

// An OTP sent to a pending sign-up can itself confirm the address. In that
// case a login must finish enrollment and replace any previously chosen
// credentials before it can initialize a profile or publish a session.
export function verifiedPurpose(flow: Challenge, user: User, enrolled: boolean): Challenge {
  if (flow.purpose === "login" && (!enrolled || !(Date.parse(user.email_confirmed_at ?? "") < flow.sent))) {
    return { ...flow, purpose: "register" };
  }
  return flow;
}

export function passwordProof(flow: Challenge, user: User, session: Session, now = Date.now()): Proof {
  if (flow.purpose === "login" || !verified(user, flow.email) || user.id !== session.user.id ||
      (flow.owner && flow.owner !== user.id) || !session.expires_at || session.expires_at * 1000 <= now) {
    throw new Error("Verification failed");
  }
  return {
    purpose: flow.purpose, step: "password", email: flow.email, owner: user.id, next: flow.next,
    id: randomBytes(16).toString("hex"), expires: Math.min(now + 300_000, session.expires_at * 1000 - 30_000),
    tokens: { access_token: session.access_token, refresh_token: session.refresh_token },
  };
}

// Short-lived, authenticated, server-only state. Never use the application's session
// cookie for an incomplete registration, reauthentication or recovery grant.
function key() {
  const value = process.env.AUTH_FLOW_SECRET;
  if (!value || !/^[a-fA-F0-9]{64}$/.test(value)) throw new Error("Missing auth configuration");
  return Buffer.from(value, "hex");
}
function context() {
  return Buffer.from("warship-auth-v1:" + process.env.NEXT_PUBLIC_SUPABASE_URL + ":" + process.env.NEXT_PUBLIC_SITE_URL);
}
export function seal(flow: Flow) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(context());
  const data = Buffer.concat([cipher.update(JSON.stringify(flow)), cipher.final()]);
  const token = Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
  if (token.length > 3800) throw new Error("Flow too large");
  return token;
}
export function open(value?: string, now = Date.now()): Flow | null {
  if (!value || value.length > 3800) return null;
  try {
    const data = Buffer.from(value, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key(), data.subarray(0, 12));
    decipher.setAAD(context());
    decipher.setAuthTag(data.subarray(12, 28));
    const flow: Flow = JSON.parse(Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString());
    return flow.expires > now ? flow : null;
  } catch { return null; }
}

export function validPassword(password: string) {
  return Array.from(password).length >= 12 && Buffer.byteLength(password) <= 72 && !password.includes("\0");
}
