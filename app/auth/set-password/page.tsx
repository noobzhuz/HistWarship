import { redirect } from "next/navigation";
import { getVerifiedUserId } from "@/lib/auth";
import { matchesOwner } from "@/lib/auth/flow";
import { readFlow } from "@/lib/auth/state";
import { savePassword } from "../actions";
import { AuthFrame, type Query } from "../auth-ui";
import { PasswordField, Submit } from "../fields";

export const metadata = { title: "Set password" };

export default async function SetPassword({ searchParams }: { searchParams: Query }) {
  const [flow, user, query] = await Promise.all([readFlow(), getVerifiedUserId(), searchParams]);
  if (flow?.step !== "password" || !matchesOwner(flow, user)) redirect("/auth/login?error=expired");
  const register = flow.purpose === "register";
  return (
    <AuthFrame title={register ? "Create a password" : "Set a new password"}
      description={<>Email verified for <strong className="break-all">{flow.email}</strong>. Use at least 12 characters. If you already have a password, this will replace it.</>}
      error={query.error} back={user ? "/settings/account" : "/auth/login"} backLabel="Cancel">
      <form action={savePassword} className="space-y-4">
        <input type="hidden" name="flow" value={flow.id} />
        <input className="sr-only" type="email" autoComplete="username" readOnly value={flow.email} tabIndex={-1} aria-label="Verified email" />
        <PasswordField label="New password" creating />
        <PasswordField label="Confirm password" name="confirm" creating />
        <p className="text-sm text-slate-600">For your security, you may need to sign in again on other devices.</p>
        <Submit>{register ? "Save password and sign in" : "Save password"}</Submit>
      </form>
    </AuthFrame>
  );
}
