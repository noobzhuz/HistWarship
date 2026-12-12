import { ExternalLink } from "lucide-react";

import { getImageAttribution } from "@/lib/image-attributions";
import { cn } from "@/lib/utils";

const getModificationNotice = (changes: string) => {
  if (/no crop/i.test(changes)) {
    return "Resized and reformatted for display; composition preserved.";
  }

  if (/crop/i.test(changes)) {
    return "Cropped, resized, and reformatted for display.";
  }

  return "Resized and reformatted for display.";
};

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
    <details
      aria-label={`Photo credit for ${attribution.imageTitle}`}
      className={cn(
        "group min-w-0 text-xs leading-5 text-slate-100",
        className,
      )}
    >
      <summary className="ml-auto w-fit cursor-pointer list-none rounded-full border border-white/25 bg-slate-950/70 px-3 py-1.5 font-medium text-white shadow-sm backdrop-blur-sm transition hover:bg-slate-950/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white [&::-webkit-details-marker]:hidden">
        Photo credit
      </summary>
      <div className="absolute bottom-full right-0 mb-2 w-72 max-w-[calc(100vw-2rem)] break-words rounded-lg border border-white/20 bg-slate-950/95 p-3 text-slate-200 shadow-xl backdrop-blur-sm">
        <p>
          Photo by <span className="font-semibold text-white">{attribution.creator}</span>
        </p>
        <p>
          License:{" "}
          <a
            href={attribution.licenseUrl}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-white underline decoration-white/50 underline-offset-2 hover:decoration-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {attribution.licenseName}
          </a>
        </p>
        <p className="mt-1">
          <a
            href={attribution.sourcePageUrl}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-white underline decoration-white/50 underline-offset-2 hover:decoration-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Original: {attribution.imageTitle}{" "}
            <ExternalLink className="inline size-3" aria-hidden="true" />
          </a>
        </p>
        <p className="mt-1 text-slate-300">
          Modified: {getModificationNotice(attribution.changes)}
        </p>
      </div>
    </details>
  );
}
