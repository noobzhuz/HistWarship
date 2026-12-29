"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function Submit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return <Button size="lg" className="w-full" type="submit" disabled={pending}>
    {pending && <LoaderCircle size={17} className="animate-spin" />}
    <span>{children}</span>
  </Button>;
}

export function PasswordField({ label, name = "password", creating = false }: {
  label: string; name?: string; creating?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm font-semibold">{label}</label>
      <div className="relative">
        <Input id={name} name={name} type={visible ? "text" : "password"} required
          autoComplete={creating ? "new-password" : "current-password"} autoCapitalize="none" spellCheck={false}
          className="pr-14" minLength={creating ? 12 : undefined} maxLength={creating ? 72 : 1024} />
        <button type="button" aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()} aria-controls={name}
          onClick={() => setVisible(v => !v)}
          className="absolute inset-y-0 right-1 grid w-12 place-items-center rounded-full text-slate-600 hover:text-sky-800 focus-visible:ring-2 focus-visible:ring-sky-700">
          {visible ? <EyeOff size={19}/> : <Eye size={19}/>}
        </button>
      </div>
    </div>
  );
}

export function CodeField({ disabled }: { disabled: boolean }) {
  const [code, setCode] = useState("");
  const { pending } = useFormStatus();
  return (
    <div>
      <label htmlFor="code" className="mb-2 block text-sm font-semibold">Six-digit code</label>
      <Input type="text" id="code" name="code" inputMode="numeric" autoComplete="one-time-code"
        required pattern="[0-9]{6}" value={code} readOnly={pending} disabled={disabled} autoFocus
        className="h-16 rounded-2xl pr-0 pl-[0.55em] text-center font-mono text-2xl font-semibold tracking-[0.55em] tabular-nums"
        onChange={event => {
          const digits = event.target.value.normalize("NFKC").replace(/\D/g, "").slice(0, 6);
          setCode(digits);
        }} />
    </div>
  );
}

export function Resend({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds);
  const { pending } = useFormStatus();
  useEffect(() => {
    const end = Date.now() + seconds * 1000;
    const timer = window.setInterval(() => {
      const delta = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(delta);
      if (!delta) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [seconds]);
  return <button type="submit" className="min-h-11 text-sm font-semibold text-sky-800 hover:underline disabled:text-slate-500 disabled:no-underline"
    disabled={pending || left > 0}>{left > 0 ? "Resend code in " + left + "s" : pending ? "Sending..." : "Resend code"}</button>;
}
