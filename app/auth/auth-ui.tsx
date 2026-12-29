import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import { ImageCredit } from "@/components/image-credit";
import { Card } from "@/components/ui/card";

export type Query = Promise<{ error?: string; next?: string; method?: string; updated?: string }>;
const messages = new Map([
  ["credentials", "The email or password was incorrect. Try again or sign in with a code."],
  ["invalid-email", "Enter a valid email address."],
  ["invalid-link", "This sign-in link is invalid or has expired. Sign in with a new code."],
  ["profile-setup", "We couldn't open your account. Please try signing in again."],
  ["configuration", "Sign-in is temporarily unavailable. Please try again later."],
  ["unavailable", "We couldn't complete that request. Please wait a moment and try again."],
  ["expired", "Your verification has expired or changed. Please start again."],
  ["cooldown", "Wait one minute before requesting another code for this address."],
  ["code", "That code is incorrect, expired or already used. Check the latest email."],
  ["attempts", "Too many attempts. Please request a new code."],
  ["weak", "Choose a different password with at least 12 characters, up to 72 bytes."],
  ["mismatch", "The passwords don't match. Please enter them again."],
  ["revoke", "Password updated, but we couldn't confirm sign-out on other devices. Please review your sessions."],
]);
export const linkStyle = "font-semibold text-sky-800 hover:underline";
export function nextPath(path: string, next: string) {
  return next ? path + (path.includes("?") ? "&" : "?") + "next=" + encodeURIComponent(next) : path;
}
const image = "/images/ships/uss-iowa/hero.webp";
export function AuthFrame({ title, description, children, error, back, backLabel }: {
  title: string; description?: React.ReactNode; children: React.ReactNode; error?: string;
  back?: string; backLabel?: string;
}) {
  const message = error && messages.get(error);
  return (
    <div className="mx-auto max-w-[1000px] px-4 py-5 sm:px-6 sm:py-10 lg:py-14">
      <Link href={back ?? "/"} className={"inline-flex items-center gap-2 text-sm " + linkStyle}>
        <ArrowLeft size={16} />{backLabel ?? "Back to discovery"}
      </Link>
      <Card className="mt-4 grid overflow-hidden md:grid-cols-[42fr_58fr]">
        <div className="relative flex min-h-24 items-end justify-between gap-2 bg-slate-900 p-4 text-white sm:min-h-32 md:min-h-[480px] md:p-6">
          <Image src={image} alt="" fill priority unoptimized className="object-cover object-[67%_53%]"/>
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/30 to-transparent md:via-transparent"/>
          <div className="relative">
            <p className="text-lg font-bold tracking-tight md:text-2xl">USS Iowa</p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-100 md:text-sm">
              <MapPin size={14} className="text-amber-400"/>Los Angeles, CA
            </p>
          </div>
          <ImageCredit imagePath={image} className="relative shrink-0 max-md:[&>div]:top-full max-md:[&>div]:bottom-auto max-md:[&>div]:z-10 max-md:[&>div]:mt-2 max-md:[&>div]:w-[min(16rem,74vw)]"/>
        </div>
        <div className="min-w-0 self-center p-5 sm:p-9 lg:px-14 lg:py-11">
          <h1 className="text-[1.7rem] leading-tight font-bold tracking-tight text-slate-950 sm:text-3xl">{title}</h1>
          {description && <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>}
          {message && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{message}</p>}
          <div className="mt-5">{children}</div>
        </div>
      </Card>
    </div>
  );
}
