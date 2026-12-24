import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";

import { requestMagicLink } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getViewer } from "@/lib/auth";
import { detailReturn } from "@/lib/detail-return";

export const metadata: Metadata = { title: "Sign in" };

type LoginPageProps = {
  searchParams: Promise<{ error?: string | string[]; next?: string }>;
};

const errorMessages: Record<string, string> = {
  "invalid-email": "Enter a valid email address to continue.",
  "invalid-link": "That sign-in link is invalid, expired, or has already been used. Request a new link to continue.",
  "profile-setup": "Your sign-in could not be completed. Please request a new link and try again.",
  "rate-limited": "Please wait a moment before requesting another sign-in link.",
  "request-failed": "We could not send a sign-in link right now. Please wait a moment and try again.",
  configuration: "Sign-in is not configured correctly yet. Please try again later.",
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [viewer, query] = await Promise.all([getViewer(), searchParams]);
  const errorKey = Array.isArray(query.error) ? query.error[0] : query.error;
  const errorMessage = errorKey ? errorMessages[errorKey] : null;

  return (
    <div className="mx-auto max-w-xl px-5 py-20 lg:px-8">
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-sky-800 hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to discovery
      </Link>

      <Card className="mt-8">
        <CardContent className="p-8 sm:p-10">
          <span className="grid size-12 place-items-center rounded-2xl bg-amber-100 text-amber-800">
            <Mail className="size-6" aria-hidden="true" />
          </span>
          <p className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-sky-800">Your account</p>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950">Sign in to Warship Explorer</h1>

          {viewer ? (
            <div className="mt-6 rounded-2xl border border-sky-200 bg-sky-50 p-5">
              <p className="font-bold text-slate-950">You are already signed in as {viewer.displayName ?? "Member"}.</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">You can now start a public community discussion.</p>
              <Button asChild className="mt-5">
                <Link href="/community/posts/new">Start a discussion</Link>
              </Button>
            </div>
          ) : (
            <>
              <p className="mt-4 leading-7 text-slate-600">
                Enter your email and we will send you a one-time sign-in link. No password is required.
              </p>

              {errorMessage && (
                <p role="alert" className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
                  {errorMessage}
                </p>
              )}

              <form action={requestMagicLink} className="mt-7 space-y-4">
                <input type="hidden" name="next" value={detailReturn(query.next)} />
                <div>
                  <label htmlFor="email" className="text-sm font-bold text-slate-800">Email address</label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    maxLength={254}
                    required
                    className="mt-2"
                    placeholder="you@example.com"
                  />
                </div>
                <Button type="submit" size="lg" className="w-full">Send sign-in link</Button>
              </form>

              <p className="mt-5 text-sm leading-6 text-slate-500">
                Signing in creates an account if you do not already have one. Browsing and reading remain open to everyone.
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
