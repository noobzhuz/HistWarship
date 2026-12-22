"use client";

import Image from "next/image";
import { useState } from "react";

const sizes = {
  small: "size-6 text-[10px] align-middle",
  feed: "size-9 text-xs",
  profile: "size-16 border-[3px] border-white text-xl shadow-sm @min-[48rem]/banner:size-24 @min-[48rem]/banner:text-3xl",
  editor: "size-20 text-2xl",
};

type Props = { name: string; url?: string | null; size?: keyof typeof sizes };

export function Avatar({ name, url, size = "feed" }: Props) {
  const [failed, setFailed] = useState<string>();
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join("").toUpperCase();
  return (
    <span aria-hidden className={"inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-sky-100 font-black text-sky-950 " + sizes[size]}>
      {url?.startsWith("https://") && url !== failed ? (
        <Image key={url} unoptimized src={url} alt="" width={96} height={96} draggable={false}
          referrerPolicy="no-referrer" className="size-full object-cover" onError={() => setFailed(url)} />
      ) : initials}
    </span>
  );
}
