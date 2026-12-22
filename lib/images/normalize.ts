import sharp from "sharp";
import { inspectImage } from "./source";

// Accept only a lossless browser-rendered square. A new encoder discards all source metadata.
export async function normalizeSquare(input: ArrayBuffer, side: number, outputLimit: number) {
  const { width, height } = inspectImage(input, "image/png");
  if (width !== side || height !== side) throw new Error("Invalid crop size");
  const { data, info } = await sharp(Buffer.from(input), {
    limitInputPixels: side * side, failOn: "warning", sequentialRead: true,
  }).timeout({ seconds: 5 }).webp({ quality: 86, effort: 4 }).toBuffer({ resolveWithObject: true });
  if (info.format !== "webp" || info.width !== side || info.height !== side || data.length > outputLimit) {
    throw new Error("Invalid encoded image");
  }
  return data;
}
