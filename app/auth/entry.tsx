import Link from "next/link";
import { redirect } from "next/navigation";
import { Mail } from "lucide-react";
import { getVerifiedUser, getViewer } from "@/lib/auth";
import { detailReturn } from "@/lib/detail-return";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { logout, passwordLogin, requestCode } from "./actions";
import { AuthFrame, linkStyle, nextPath, type Query } from "./auth-ui";
import { PasswordField, Submit } from "./fields";

const copy = {
  password: ["Welcome back", "Sign in to your Warship Explorer account."],
  login: ["Sign in with a code", "Get a six-digit code at the email address you use for Warship Explorer."],
  register: ["Create an account", "Verify your email with a six-digit code, then create a password."],
  recover: ["Set or reset password", "Enter your account email to get a verification code. This also works if you used a magic link before."],
};

export async function Entry({ searchParams, mode }: { searchParams: Query; mode?: "register" | "recover" }) {
  const [query, user] = await Promise.all([searchParams, getVerifiedUser()]);
  const next = detailReturn(query.next);
  if (user) {
    if (await getViewer()) redirect(next || "/settings/account");
    return <AuthFrame title="Finish signing in" description="Your profile is not ready. Sign out and verify your email with a new code.">
      <form action={logout}><Submit>Sign out</Submit></form>
    </AuthFrame>;
  }
  const purpose = mode ?? (query.method === "code" ? "login" : "password");
  const password = purpose === "password";
  const [title, description] = copy[purpose];
  const reset = nextPath("/auth/forgot-password", next);
  return (
    <AuthFrame title={title} description={description} error={query.error}
      back={password ? "/" : nextPath("/auth/login", next)} backLabel={password ? "Back to discovery" : "Back to sign in"}>
      {password && query.updated === "1" && <p role="status" className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">Password updated. Sign in with your new password.</p>}
      <form action={password ? passwordLogin : requestCode} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        {!password && <input type="hidden" name="purpose" value={purpose} />}
        <div>
          <label htmlFor="email" className="mb-2 block text-sm font-semibold">Email address</label>
          <Input type="email" id="email" name="email" required maxLength={254} placeholder="you@example.com"
            autoComplete={purpose === "register" ? "email" : "username"} inputMode="email" autoCapitalize="none" spellCheck={false} />
        </div>
        {password && <div className="relative">
          <PasswordField label="Password" />
          <Link href={reset} className={"absolute top-0 right-0 text-sm " + linkStyle}>Forgot password?</Link>
        </div>}
        <Submit>{password ? "Sign in" : "Send code"}</Submit>
      </form>
      {password && <>
        <div className="my-4 flex items-center gap-3 text-xs text-slate-500 before:h-px before:flex-1 before:bg-slate-200 after:h-px after:flex-1 after:bg-slate-200">or</div>
        <Button asChild variant="outline" size="lg" className="w-full px-2 text-sm sm:text-base">
          <Link href={nextPath("/auth/login?method=code", next)}><Mail size={17}/>Sign in with an email code</Link>
        </Button>
        <p className="mt-4 text-center text-sm text-slate-600">Used a magic link before? <Link href={reset} className={linkStyle}>Set a password</Link></p>
      </>}
      <p className="mt-5 border-t border-slate-200 pt-5 text-center text-sm text-slate-600">
        {purpose === "register" || purpose === "recover" ?
          <>Already have a password? <Link className={linkStyle} href={nextPath("/auth/login", next)}>Sign in</Link></> :
          <>New to Warship Explorer? <Link className={linkStyle} href={nextPath("/auth/register", next)}>Create an account</Link></>}
      </p>
    </AuthFrame>
  );
}
