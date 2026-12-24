"use client";

import { watchCollection } from "@/lib/collections/changes";
import { useLinkStatus } from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";

function Loading() {
  return <span role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-sm font-bold text-white shadow-lg">
    Loading collection...
  </span>;
}

export function CollectionPending() {
  const { pending } = useLinkStatus();
  return pending ? <Loading /> : null;
}

export function CollectionForm({ base, children }: { base: string; children: ReactNode }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return <form action={base} method="get" aria-busy={pending}
    className="flex min-w-0 flex-[1_1_21rem] gap-2 sm:max-w-md"
    onSubmit={event => {
      event.preventDefault();
      const query = new URLSearchParams();
      new FormData(event.currentTarget).forEach((value, key) => {
        if (typeof value === "string" && value.trim()) query.set(key, value.trim());
      });
      start(() => router.push(base + "?" + query, { scroll: false }));
    }}>
    {children}
    {pending && <Loading />}
  </form>;
}

export function RefreshProfile({ snapshot }: { snapshot?: string }) {
  const router = useRouter();
  useEffect(() => watchCollection(() => router.refresh(), snapshot), [router, snapshot]);
  return null;
}

export function SortSelect({ value, children }: { value: string; children: ReactNode }) {
  return <select aria-label="Sort by" name="sort" defaultValue={value}
    onChange={event => event.currentTarget.form?.requestSubmit()}
    className="min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm">
    {children}
  </select>;
}

export function CardPhoto({ image, fallback, fit, alt, children, sizes }: {
  image: string; fallback: string; fit: string; alt: string; sizes?: string; children: ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  return <>
    <Image src={failed ? fallback : image} fill alt={failed ? "" : alt} className={fit}
      sizes={sizes ?? "(min-width: 1280px) 305px, (min-width: 1024px) 24vw, (min-width: 768px) 36vw, (min-width: 360px) 47vw, 95vw"}
      onError={() => setFailed(true)} />
    {!failed && children}
  </>;
}
