"use client";

import Image from "next/image";
import { useState } from "react";

export function FeedAvatar({ name, url }: { name: string; url: string | null }) {
  const [failed, setFailed] = useState(false);
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join("").toUpperCase();
  return (
    <span aria-hidden className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-sky-100 text-xs font-bold text-sky-900">
      {!failed && url?.startsWith("https://") ? (
        <Image unoptimized src={url} alt="" width={36} height={36} referrerPolicy="no-referrer"
          className="size-9 object-cover" onError={() => setFailed(true)} />
      ) : initials}
    </span>
  );
}
