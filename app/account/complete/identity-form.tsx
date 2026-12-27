"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { submitIdentity } from "./actions";

export function IdentityForm({ formRevision, username, displayName }: { formRevision: string; username: string | null; displayName: string }) {
  const [message, action, pending] = useActionState(submitIdentity, "");
  const [handle, setHandle] = useState("");
  const [name, setName] = useState(displayName);

  return (
    <form action={action} className="mt-6 space-y-5">
      <input type="hidden" name="profileRevision" value={formRevision} />
      {username ? (
        <>
          <input type="hidden" name="mode" value="edit" />
          <p className="font-bold text-sky-900">@{username}</p>
        </>
      ) : (
        <div>
          <label className="text-sm font-bold" htmlFor="username">Username</label>
          <Input id="username" name="username" className="mt-2" required autoCapitalize="none"
            spellCheck={false} autoComplete="off" aria-describedby="username-help"
            value={handle} onChange={event => setHandle(event.target.value)} />
          <p id="username-help" className="mt-2 text-sm text-slate-600">
            Use 3–24 letters (A–Z), numbers or underscores. We save it in lowercase.
            <strong> You can’t change it later.</strong>
          </p>
        </div>
      )}
      <div>
        <label className="text-sm font-bold" htmlFor="displayName">Display name</label>
        <Input id="displayName" name="displayName" required className="mt-2" aria-describedby="name-help"
          value={name} onChange={event => setName(event.target.value)} />
        <p id="name-help" className="mt-2 text-sm text-slate-600">Up to 50 characters. You can edit this later.</p>
      </div>
      {message && <p role="alert" className="text-sm font-semibold text-red-700">{message}</p>}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Saving…" : username ? "Save display name" : "Claim username"}
      </Button>
    </form>
  );
}
