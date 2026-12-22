"use client";

import { useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { ProfileBanner } from "./profile-banner";

const viewports = {
  Desktop: { width: 1440, height: 960 },
  Mobile: { width: 390, height: 844 },
};
type Mode = keyof typeof viewports;

export function CoverPreview({ onPosition, ...banner }: ComponentProps<typeof ProfileBanner> & {
  onPosition: (value: number) => void;
}) {
  const [mode, setMode] = useState<Mode>("Desktop");
  const frame = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const drag = useRef<{ start: number; y: number } | null>(null);
  const { width, height } = viewports[mode];

  useLayoutEffect(() => {
    if (!window.matchMedia("(min-width: 48rem)").matches) setMode("Mobile");
  }, []);

  useLayoutEffect(() => {
    const outer = frame.current!;
    const inner = scene.current!;
    // Lay out at native width first, including any extra height required by the bio.
    function fit() {
      const scale = outer.clientWidth / width;
      inner.style.transform = `scale(${scale})`;
      outer.style.height = `${inner.offsetHeight * scale}px`;
    }
    inner.style.setProperty("--profile-vh", `${height / 100}px`);
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [width, height]);

  return (
    <>
      <div role="group" aria-label="Cover preview" className="my-3 inline-flex rounded-lg bg-slate-100 p-1">
        {(["Desktop", "Mobile"] as const).map(option => (
          <button key={option} type="button" aria-pressed={mode === option} onClick={() => setMode(option)}
            className="rounded-md px-3 py-1.5 text-xs font-semibold text-slate-600 aria-pressed:bg-white aria-pressed:text-sky-900 aria-pressed:shadow-sm">
            {option}
          </button>
        ))}
      </div>
      <div ref={frame} style={{ maxWidth: width }}
        className={"relative mx-auto overflow-hidden rounded-lg bg-slate-900 select-none " +
          (banner.cover ? "touch-none cursor-grab active:cursor-grabbing" : "")}
        onPointerDown={event => {
          if (!banner.cover || !event.isPrimary || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { start: event.clientY, y: banner.y };
        }}
        onLostPointerCapture={() => { drag.current = null; }}
        onPointerMove={event => {
          if (!drag.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
          const delta = (drag.current.start - event.clientY) / event.currentTarget.getBoundingClientRect().height;
          onPosition(Math.round(Math.max(0, Math.min(100, drag.current.y + delta * 100))));
        }}>
        <div inert ref={scene} style={{ width }} className="pointer-events-none absolute top-0 left-0 origin-top-left">
          <ProfileBanner {...banner} credit={
            <span className="shrink-0 rounded-full border border-white/25 bg-slate-950/90 px-3 py-1.5 text-xs leading-5 font-medium">Photo credit</span>
          } />
        </div>
      </div>
    </>
  );
}
