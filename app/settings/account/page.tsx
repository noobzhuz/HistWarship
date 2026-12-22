import { redirect } from "next/navigation";
import { logout } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth";

export default async function Account() {
  const viewer = await getViewer();
  if (!viewer) redirect("/auth/login");
  const { data: { user } } = await (await createClient()).auth.getUser();
  if (!user || user.id !== viewer.id) redirect("/auth/login");
  return (
    <>
      <h2 className="border-b border-slate-200 pb-4 text-2xl font-bold">Account</h2>
      <dl className="my-6 space-y-2 text-sm">
        <dt className="font-bold">Sign-in email · Only me</dt>
        <dd className="break-all">{user.email}</dd>
        <dt className="pt-4 font-bold">Sign-in method</dt>
        <dd>Email magic link</dd>
      </dl>
      <form action={logout}><Button variant="outline">Log out</Button></form>
    </>
  );
}
