export const side = 512;
export const maxCropBytes = 1280 * 1024;
export const maxAvatarBytes = 512 * 1024;
export const centered = { zoom: 1, x: 0, y: 0 };
export type Crop = typeof centered;

// Offsets are fractions of the full image, so zoom stays centered on the chosen point.
export function clampCrop({ width, height }: { width: number; height: number }, crop: Crop) {
  const zoom = Math.min(4, Math.max(1, crop.zoom));
  const edge = Math.min(width, height) / zoom;
  function clamp(offset: number, length: number) {
    const limit = (1 - edge / length) / 2;
    return Math.min(limit, Math.max(-limit, offset));
  }
  return { zoom, x: clamp(crop.x, width), y: clamp(crop.y, height) };
}

export function drawCrop(canvas: HTMLCanvasElement, image: ImageBitmap, crop: Crop) {
  const { width, height } = image;
  const { x, y, zoom } = clampCrop(image, crop);
  const edge = Math.min(width, height) / zoom;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.clearRect(0, 0, side, side);
  ctx.drawImage(image, (0.5 + x) * width - edge / 2, (0.5 + y) * height - edge / 2, edge, edge, 0, 0, side, side);
}
