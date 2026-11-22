import { ExternalLink } from "lucide-react";

import { getImageAttribution } from "@/lib/image-attributions";
import { cn } from "@/lib/utils";

export function ImageCredit({
  imagePath,
  className,
}: {
  imagePath: string;
  className?: string;
}) {
  const attribution = getImageAttribution(imagePath);

  if (!attribution) return null;

  return (
    <div
      aria-label={`Photo credit for ${attribution.imageTitle}`}
      className={cn(
        "min-w-0 max-w-[calc(100%-2rem)] break-words rounded-xl border border-white/20 bg-slate-950/85 px-3 py-2 text-xs leading-5 text-slate-100 shadow-lg backdrop-blur-sm sm:max-w-sm",
        className,
      )}
    >
      <p className="min-w-0">
        <a
          href={attribution.sourcePageUrl}
          target="_blank"
          rel="noreferrer"
          className="break-words font-semibold text-white underline decoration-white/50 underline-offset-2 hover:decoration-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          {attribution.imageTitle} <ExternalLink className="inline size-3" aria-hidden="true" />
        </a>
      </p>
      <p>
        Photo: <span className="font-semibold text-white">{attribution.creator}</span>{" "}
        ·{" "}
        <a
          href={attribution.licenseUrl}
          target="_blank"
          rel="noreferrer"
          className="break-words font-semibold text-white underline decoration-white/50 underline-offset-2 hover:decoration-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          {attribution.licenseName}
        </a>
      </p>
      <p className="text-slate-300">Photo date: {attribution.photographedAt}</p>
      <details className="mt-1 text-slate-300">
        <summary className="w-fit max-w-full cursor-pointer rounded font-medium text-white underline decoration-white/40 underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
          Image changes and reuse details
        </summary>
        <p className="mt-1 break-words border-t border-white/15 pt-1">{attribution.changes}</p>
      </details>
    </div>
  );
}
