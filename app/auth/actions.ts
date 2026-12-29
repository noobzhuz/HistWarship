"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ensureUserProfile, getVerifiedUser, hasProfile } from "@/lib/auth";
import { challenge, cooldown, matchesOwner, maxAttempts, passwordProof, validPassword, verifiedPurpose, type Challenge, type Purpose } from "@/lib/auth/flow";
import { authenticate, changePassword, isolatedAuth, passwordSignIn, publishSession, sendCode } from "@/lib/auth/service";
import { readFlow, writeFlow } from "@/lib/auth/state";
import { detailReturn } from "@/lib/detail-return";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

const text = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
};
const emailOf = (form: FormData) => text(form, "email").trim().toLowerCase();
const validEmail = (value: string) => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const login = "/auth/login";
const expired = login + "?error=expired";
const unavailable = login + "?error=unavailable";
const suffix = (next: string) => next ? "&next=" + encodeURIComponent(next) : "";

async function run(operation: () => Promise<string>): Promise<never> {
  let destination = unavailable;
  try {
    const origin = (await headers()).get("origin");
    if (isSupabaseConfigured() && origin && origin === new URL(process.env.NEXT_PUBLIC_SITE_URL!).origin) {
      destination = await operation();
    }
  } catch {
    // Never pass Auth, Prisma, credentials, codes or tokens to logs or the URL.
  }
  redirect(destination);
}

async function signIn(result: NonNullable<Awaited<ReturnType<typeof authenticate>>>, next: string) {
  const ok = await publishSession(result.user, result.session, ensureUserProfile, async session => {
    const ssr = await createClient();
    const { data, error } = await ssr.auth.setSession({
      access_token: session.access_token, refresh_token: session.refresh_token,
    });
    return !error && data.user?.id === result.user.id;
  });
  if (!ok) return login + "?error=profile-setup";
  await writeFlow(null);
  revalidatePath("/", "layout");
  return detailReturn(next) || "/community?auth=signed-in";
}

export async function passwordLogin(form: FormData) {
  return run(async () => {
    const next = detailReturn(form.get("next"));
    if (await getVerifiedUser()) return next || "/settings/account";
    const email = emailOf(form);
    const password = text(form, "password");
    const fail = login + "?error=credentials" + suffix(next);
    if (!validEmail(email) || !password || password.length > 1024) return fail;
    const result = await passwordSignIn(isolatedAuth(), email, password, hasProfile);
    return result ? signIn(result, next) : fail;
  });
}

async function issue(flow: Challenge) {
  // Check that protected state can be written before asking Auth to send mail.
  await writeFlow(flow);
  if (!await sendCode(isolatedAuth(), flow)) return "/auth/verify?error=unavailable";
  return "/auth/verify";
}

export async function requestCode(form: FormData) {
  return run(async () => {
    const purpose = text(form, "purpose") as Purpose;
    if (!["login", "register", "recover", "settings"].includes(purpose)) return expired;
    const user = await getVerifiedUser();
    const settings = purpose === "settings";
    if (settings && (!user || user.id !== text(form, "owner"))) return expired;
    if (!settings && user) return "/settings/account";
    const email = settings ? user!.email : emailOf(form);
    const next = detailReturn(form.get("next"));
    if (!validEmail(email)) return login + "?error=invalid-email" + suffix(next);
    const previous = await readFlow();
    if (previous?.step === "code" && previous.email === email && Date.now() - previous.sent < cooldown) {
      if (previous.purpose !== purpose) return login + "?error=cooldown" + suffix(next);
      return "/auth/verify?error=cooldown";
    }
    return issue(challenge(purpose, email, user?.id ?? null, next));
  });
}

export async function resendCode(form: FormData) {
  return run(async () => {
    const flow = await readFlow();
    if (flow?.step !== "code" || flow.id !== text(form, "flow") ||
        !matchesOwner(flow, (await getVerifiedUser())?.id ?? null)) return expired;
    if (Date.now() - flow.sent < cooldown) return "/auth/verify?error=cooldown";
    return issue(challenge(flow.purpose, flow.email, flow.owner, flow.next));
  });
}

export async function verifyCode(form: FormData) {
  return run(async () => {
    const flow = await readFlow();
    if (flow?.step !== "code" || flow.id !== text(form, "flow") ||
        !matchesOwner(flow, (await getVerifiedUser())?.id ?? null)) return expired;
    const token = text(form, "code");
    if (flow.attempts >= maxAttempts) return "/auth/verify?error=attempts";
    if (!/^[0-9]{6}$/.test(token)) return "/auth/verify?error=code";
    await writeFlow({ ...flow, attempts: flow.attempts + 1 });
    const result = await authenticate(isolatedAuth(), flow.email, token, flow);
    if (!result) return "/auth/verify?error=code";
    const confirmed = verifiedPurpose(flow, result.user, flow.purpose !== "login" || await hasProfile(result.user.id));
    if (confirmed.purpose === "login") return signIn(result, confirmed.next);
    await writeFlow(passwordProof(confirmed, result.user, result.session));
    return "/auth/set-password";
  });
}

export async function savePassword(form: FormData) {
  return run(async () => {
    const proof = await readFlow();
    if (proof?.step !== "password" || proof.id !== text(form, "flow") ||
        !matchesOwner(proof, (await getVerifiedUser())?.id ?? null)) return expired;
    const password = text(form, "password");
    if (!validPassword(password)) return "/auth/set-password?error=weak";
    if (password !== text(form, "confirm")) return "/auth/set-password?error=mismatch";

    const changed = await changePassword(isolatedAuth(), proof, password);
    if (changed === "weak") return "/auth/set-password?error=weak";
    await writeFlow(null);
    if (changed === "revoke") return login + "?error=revoke";
    if (!changed) return expired;
    revalidatePath("/", "layout");
    if (proof.purpose === "recover") {
      await ensureUserProfile(proof.owner);
      return login + "?updated=1";
    }
    // Password changes can invalidate previous sessions. Establish a normal,
    // verified session for the same UUID without publishing a recovery grant.
    const fresh = await authenticate(isolatedAuth(), proof.email, password);
    if (!fresh || fresh.user.id !== proof.owner) return login + "?updated=1";
    const destination = await signIn(fresh, proof.next);
    if (proof.purpose === "settings" && !destination.startsWith("/auth/")) return "/settings/account?updated=1";
    return destination;
  });
}

export async function logout() {
  await writeFlow(null);
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
