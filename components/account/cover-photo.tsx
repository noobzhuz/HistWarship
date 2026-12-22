"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { X } from "lucide-react";
import type { Cover } from "@/lib/profile-cover";

export function CoverPhoto({ cover, y }: { cover: Cover; y: number }) {
  const [failed, setFailed] = useState("");
  return failed === cover.image ? null : (
    <Image fill priority alt="" draggable={false} sizes="100vw" src={cover.image}
      onError={() => setFailed(cover.image)} className="pointer-events-none object-cover"
      style={{ objectPosition: `50% ${y}%` }} />
  );
}

export function ReadBio({ text }: { text: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} aria-label="Read full biography"
        className="mt-1 line-clamp-2 text-left text-sm leading-5 text-white [overflow-wrap:anywhere] hover:underline">
        {text}
      </button>
      <dialog ref={dialog} aria-label="Biography"
        className="fixed inset-0 m-auto w-[min(90vw,28rem)] rounded-xl bg-white p-6 text-slate-900 backdrop:bg-slate-950/60">
        <button type="button" className="float-right ml-2 rounded p-1 hover:bg-slate-100" aria-label="Close biography" onClick={() => dialog.current?.close()}><X size={18} /></button>
        <h2 className="mb-3 font-bold">Biography</h2>
        <p className="whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere]">{text}</p>
      </dialog>
    </>
  );
}
