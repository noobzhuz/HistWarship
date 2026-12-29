import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getVerifiedUserId } from "@/lib/auth";
import { cooldown, matchesOwner, maxAttempts } from "@/lib/auth/flow";
import { readFlow } from "@/lib/auth/state";
import { resendCode, verifyCode } from "../actions";
import { AuthFrame, linkStyle, nextPath, type Query } from "../auth-ui";
import { CodeField, Resend, Submit } from "../fields";

export const metadata = { title: "Verify email" };

export default async function Verify({ searchParams }: { searchParams: Query }) {
  const [flow, user, query] = await Promise.all([readFlow(), getVerifiedUserId(), searchParams]);
  if (flow?.step !== "code" || !matchesOwner(flow, user)) redirect("/auth/login?error=expired");
  const settings = flow.purpose === "settings";
  const back = nextPath({
    login: "/auth/login?method=code", register: "/auth/register", recover: "/auth/forgot-password", settings: "/settings/account",
  }[flow.purpose], flow.next);
  const wait = Math.max(0, Math.ceil((flow.sent + cooldown - Date.now()) / 1000));
  const blocked = flow.attempts >= maxAttempts;
  return (
    <AuthFrame title="Check your email" error={blocked ? "attempts" : query.error}
      back={back} backLabel={settings ? "Back to account" : "Change email"}
      description={<>If eligible, <strong className="break-all text-slate-900">{flow.email}</strong> will receive a code. Enter it here within 10 minutes.</>}>
      <form action={verifyCode} className="space-y-5" key={flow.id + flow.attempts}>
        <input type="hidden" name="flow" value={flow.id} />
        <CodeField disabled={blocked} />
        {blocked ? <Button type="button" disabled className="w-full" size="lg">Verify code</Button> :
          <Submit>{flow.purpose === "login" ? "Verify and sign in" : "Verify code"}</Submit>}
      </form>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3">
        <form action={resendCode}>
          <input type="hidden" name="flow" value={flow.id} />
          <Resend key={flow.id} seconds={wait} />
        </form>
        <Link href={settings ? back : nextPath("/auth/login", flow.next)} className={"text-sm " + linkStyle}>
          {settings ? "Cancel" : "Back to sign in"}
        </Link>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-600">Check your spam folder if the email hasn&apos;t arrived. Never share your code.</p>
    </AuthFrame>
  );
}
