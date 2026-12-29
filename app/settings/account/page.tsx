import { redirect } from "next/navigation";
import { BadgeCheck, KeyRound } from "lucide-react";
import { logout, requestCode } from "@/app/auth/actions";
import { Submit } from "@/app/auth/fields";
import { Button } from "@/components/ui/button";
import { getVerifiedUser, getViewer } from "@/lib/auth";

export default async function Account({ searchParams }: { searchParams: Promise<{ updated?: string }> }) {
  const [viewer, user, query] = await Promise.all([getViewer(), getVerifiedUser(), searchParams]);
  if (!user || user.id !== viewer?.id) redirect("/auth/login");
  return (
    <>
      <h2 className="border-b border-slate-200 pb-4 text-2xl font-bold">Account</h2>
      {query.updated === "1" && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">Password updated.</p>}
      <dl className="my-6">
        <dt className="text-sm font-semibold text-slate-700">Sign-in email &middot; Only me</dt>
        <dd className="mt-2 flex flex-wrap items-center gap-2">
          <span className="break-all">{user.email}</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800"><BadgeCheck size={15}/>Verified</span>
        </dd>
      </dl>
      <section className="mb-6 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
        <h3 className="flex items-center gap-2 text-lg font-bold"><KeyRound size={19}/>Password</h3>
        <p className="mt-2 max-w-lg text-sm leading-6 text-slate-600">Set your first password or change it with a fresh code sent to your sign-in email. You can still sign in with an email code.</p>
        <form action={requestCode} className="mt-4 max-w-xs">
          <input type="hidden" name="owner" value={viewer.id}/>
          <input type="hidden" name="purpose" value="settings"/>
          <Submit>Set or change password</Submit>
        </form>
      </section>
      <form action={logout}><Button variant="outline">Log out</Button></form>
    </>
  );
}
