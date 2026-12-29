import type { Metadata } from "next";
import Link from "next/link";
import { MailCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Check your email" };

export default function CheckEmailPage() {
  return (
    <div className="mx-auto max-w-xl px-5 py-20 lg:px-8">
      <Card>
        <CardContent className="p-8 text-center sm:p-10">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-amber-100 text-amber-800">
            <MailCheck className="size-7" aria-hidden="true" />
          </span>
          <h1 className="mt-6 text-3xl font-black tracking-tight text-slate-950">Check your email</h1>
          <p className="mt-4 leading-7 text-slate-600">
            We sent a one-time sign-in link if the address can receive messages. Open the link to continue.
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            Open the link in the same browser where you requested it. The link is single-use and time-limited; if it expires, sign in with a password or email code.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button asChild><Link href="/">Return home</Link></Button>
            <Button asChild variant="outline"><Link href="/auth/login?method=code">Use an email code</Link></Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
