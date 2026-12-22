"use client";

import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, RotateCcw, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/avatar";
import { inspectImage, maxSourceBytes } from "@/lib/images/source";
import { centered, clampCrop, drawCrop, side, type Crop } from "@/lib/avatars/crop";

function CropPreview({ image, crop, change, canvas }: {
  image: ImageBitmap;
  crop: Crop;
  change: (crop: Crop) => void;
  canvas: React.RefObject<HTMLCanvasElement | null>;
}) {
  const drag = useRef<{ x: number; y: number; start: Crop } | null>(null);
  useLayoutEffect(() => {
    drawCrop(canvas.current!, image, crop);
  }, [image, crop, canvas]);

  function move(start: Crop, dx: number, dy: number) {
    const edge = Math.min(image.width, image.height) / start.zoom;
    change(clampCrop(image, {
      ...start, x: start.x - dx * edge / image.width, y: start.y - dy * edge / image.height,
    }));
  }

  return <>
    <canvas ref={canvas} width={side} height={side} tabIndex={0} role="group" aria-label="Position avatar"
      aria-describedby="crop-help"
      className="mx-auto block size-[min(64vw,34dvh,17rem)] touch-none cursor-grab rounded-full bg-sky-100 shadow-md ring-2 ring-slate-200 focus-visible:outline-4 focus-visible:outline-sky-700 active:cursor-grabbing"
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, y: event.clientY, start: crop };
      }}
      onLostPointerCapture={() => { drag.current = null; }}
      onPointerMove={event => {
        const point = drag.current;
        if (!point || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const width = event.currentTarget.getBoundingClientRect().width;
        move(point.start, (event.clientX - point.x) / width, (event.clientY - point.y) / width);
      }}
      onKeyDown={event => {
        const keys: Record<string, number[]> = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] };
        const delta = keys[event.key];
        if (!delta) return;
        event.preventDefault();
        const step = event.shiftKey ? 0.1 : 0.02;
        move(crop, delta[0] * step, delta[1] * step);
      }} />
    <p id="crop-help" className="my-3 text-center text-xs text-slate-600">Drag or use arrow keys to move the photo.</p>
    <div className="flex items-center gap-3 text-sm font-semibold">
      <label htmlFor="avatar-zoom">Zoom</label>
      <input type="range" min="1" max="4" step="0.01" id="avatar-zoom" value={crop.zoom}
        aria-valuetext={Math.round(crop.zoom * 100) + "%"} className="h-10 min-w-0 flex-1 accent-sky-800"
        onChange={event => change(clampCrop(image, { ...crop, zoom: event.target.valueAsNumber }))} />
      <button type="button" className="flex h-10 items-center gap-1 text-sky-800" onClick={() => change(centered)}>
        <RotateCcw size={14} />Reset
      </button>
    </div>
  </>;
}

type Props = { name: string; url: string | null; revision: string; banner?: boolean };

export function AvatarEditor({ name, url, revision, banner }: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState<ImageBitmap>();
  const [crop, setCrop] = useState(centered);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [refreshing, startRefresh] = useTransition();
  const [notice, setNotice] = useState("");
  const generation = useRef(0);
  const openedRevision = useRef(revision);

  useEffect(() => () => image?.close(), [image]);

  function reset() {
    generation.current++;
    setImage(undefined);
    setRemoving(false);
    setError("");
    setStatus("");
    setCrop(centered);
  }

  function open() {
    setNotice("");
    openedRevision.current = revision;
    dialog.current?.showModal();
  }

  async function select(source: File) {
    reset();
    const ticket = generation.current;
    setStatus("Opening photo…");
    try {
      if (source.size > maxSourceBytes) throw new Error("Choose a photo up to 5 MB.");
      const bytes = await source.arrayBuffer();
      const size = inspectImage(bytes, source.type);
      const bitmap = await createImageBitmap(new Blob([bytes], { type: source.type }), { imageOrientation: "from-image" }).catch(() => null);
      if (!bitmap || bitmap.width * bitmap.height !== size.width * size.height) {
        bitmap?.close();
        throw new Error("Could not open this photo. Try another image.");
      }
      if (ticket !== generation.current || !dialog.current?.open) return bitmap.close();
      setImage(bitmap);
    } catch (cause) {
      if (ticket === generation.current) setError(cause instanceof Error ? cause.message : "Cannot read this photo.");
    } finally {
      if (ticket === generation.current) setStatus("");
    }
  }

  async function save() {
    setError("");
    setStatus("Saving…");
    try {
      const body = removing ? null : await new Promise<Blob>((resolve, reject) =>
        canvas.current!.toBlob(blob => blob ? resolve(blob) : reject(), "image/png"));
      const response = await fetch("/api/account/avatar", {
        method: removing ? "DELETE" : "PUT", body, signal: AbortSignal.timeout(45000), headers: { "If-Match": openedRevision.current },
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 409) startRefresh(() => router.refresh());
        setError(result.error || "Could not save your avatar.");
        return;
      }
      setNotice(removing ? "Avatar removed." : "Avatar saved.");
      dialog.current?.close();
      startRefresh(() => router.refresh());
    } catch {
      setError("Could not confirm the change. Check your connection and try again.");
    } finally {
      setStatus("");
    }
  }

  const busy = !!status;
  return <>
    {banner ? (
      <button type="button" className="group relative grid shrink-0 rounded-full focus-visible:outline-4 focus-visible:outline-amber-400"
        disabled={refreshing} aria-label="Edit avatar" aria-haspopup="dialog" onClick={open}>
        <Avatar name={name} url={url} size="profile" />
        <span className="absolute right-0 bottom-0 grid size-7 place-items-center rounded-full bg-slate-950/85 text-white ring-2 ring-white transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:hover)]:opacity-0">
          <Camera size={16} />
        </span>
      </button>
    ) : (
      <section className="mt-6 flex items-center gap-4 border-y border-slate-200 py-5">
        <Avatar name={name} url={url} size="editor" />
        <div>
          <h3 className="font-bold">Avatar</h3>
          <p className="mb-2 text-sm text-slate-600">Public photo · Saves separately</p>
          <Button type="button" disabled={refreshing} variant="outline" aria-haspopup="dialog" onClick={open}>
            <Camera size={16} /> Edit avatar
          </Button>
        </div>
      </section>
    )}
    <span role="status" className={banner ? "sr-only" : "text-sm text-emerald-800"}>{notice}</span>
    <dialog ref={dialog} aria-labelledby="avatar-title" onClose={reset}
      onCancel={event => { if (busy) event.preventDefault(); }}
      onKeyDown={event => { if (event.key === "Enter" && !(event.target instanceof HTMLButtonElement)) event.preventDefault(); }}
      onChange={event => event.stopPropagation()}
      className="fixed inset-0 m-auto max-h-[94dvh] w-[min(94vw,25rem)] overflow-y-auto rounded-3xl bg-white p-5 text-left text-slate-950 shadow-xl backdrop:bg-slate-950/65">
      <h2 id="avatar-title" className="text-xl font-bold">Edit avatar</h2>
      <p className="mt-1 mb-5 text-sm text-slate-600">Public on your profile and in Community.</p>
      <fieldset disabled={busy} className="min-w-0">
        {image ? <CropPreview image={image} crop={crop} change={setCrop} canvas={canvas} /> :
          <div className="grid justify-items-center gap-3">
            <Avatar name={name} url={removing ? null : url} size="editor" />
            {removing && <p className="text-sm">Save to restore your initials.</p>}
          </div>}
        <input type="file" ref={file} hidden accept="image/jpeg,image/png,image/webp" aria-label="Choose avatar file"
          onChange={event => {
            const source = event.target.files?.[0];
            event.target.value = "";
            if (source) void select(source);
          }}/>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button type="button" variant="outline" onClick={() => file.current?.click()}>
            <Upload size={15} />{image ? "Choose another" : url ? "Replace photo" : "Upload photo"}
          </Button>
          {url && !removing && <button type="button" className="h-10 px-2 text-sm font-semibold text-red-700"
            onClick={() => { reset(); setRemoving(true); }}>Remove</button>}
        </div>
        <p className="mt-2 text-center text-xs text-slate-500">JPEG, PNG or WebP · Up to 5 MB</p>
      </fieldset>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      {busy && <p role="status" className="mt-3 text-sm text-sky-900">{status}</p>}
      <div className="mt-5 flex justify-end gap-2 border-t border-slate-200 pt-4">
        <Button type="button" variant="ghost" disabled={busy} onClick={() => dialog.current?.close()}>Cancel</Button>
        <Button type="button" disabled={busy || (!image && !removing)} onClick={save}>Save</Button>
      </div>
    </dialog>
  </>;
}
