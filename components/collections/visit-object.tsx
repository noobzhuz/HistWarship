import { Landmark, Ship } from "lucide-react";

export function VisitObject({ kind, name }: { kind: "Museum" | "Ship"; name: string }) {
  const Icon = kind === "Museum" ? Landmark : Ship;
  return <span className="inline-flex max-w-full items-start gap-1.5 align-top">
    <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
    <span><span className="sr-only">{kind} </span>{name}</span>
  </span>;
}
