// Inspect the container before allocating a decoded bitmap. Never infer format from the filename.
export const maxSourceBytes = 5 * 1024 * 1024;
export const maxPixels = 24_000_000;
const invalid = "Choose a valid, still JPEG, PNG or WebP image.";

function check(condition: boolean): asserts condition {
  if (!condition) throw new Error(invalid);
}

function dimensions(width: number, height: number) {
  check(width > 0 && height > 0);
  if (width > 8192 || height > 8192 || width * height > maxPixels) {
    throw new Error("Choose a smaller photo (up to 24 megapixels and 8,192 pixels per side).");
  }
  return { width, height };
}

export function inspectImage(buffer: ArrayBuffer, mime: string) {
  const view = new DataView(buffer);
  const length = view.byteLength;
  if (length > maxSourceBytes) throw new Error("Choose a photo up to 5 MB.");
  check(length >= 24);
  const u8 = (i: number) => view.getUint8(i);
  const tag = (i: number) => String.fromCharCode(u8(i), u8(i+1), u8(i+2), u8(i+3));

  if (mime === "image/png") {
    check(view.getUint32(0) === 0x89504e47 && view.getUint32(4) === 0x0d0a1a0a);
    check(view.getUint32(8) === 13 && tag(12) === "IHDR");
    const size = dimensions(view.getUint32(16), view.getUint32(20));
    for (let i = 8; i + 12 <= length;) {
      const type = tag(i + 4);
      const bytes = view.getUint32(i);
      check(type !== "acTL" && type !== "fcTL" && type !== "fdAT");
      i += 12 + bytes;
      if (type === "IEND") {
        check(i === length && !bytes);
        return size;
      }
    }
  } else if (mime === "image/webp") {
    check(tag(0) === "RIFF" && tag(8) === "WEBP" && view.getUint32(4, true) === length - 8);
    let size;
    for (let i = 12; i < length;) {
      check(i + 8 <= length);
      const type = tag(i);
      const n = view.getUint32(i + 4, true);
      i += 8;
      check(i + n <= length && type !== "ANIM" && type !== "ANMF");
      if (type === "VP8X") {
        check(n === 10 && !(u8(i) & 2));
        dimensions(1 + (view.getUint32(i + 4, true) & 0xffffff), 1 + (view.getUint32(i + 6, true) >>> 8));
      } else if (type === "VP8 ") {
        check(!size && n >= 10);
        size = dimensions(view.getUint16(i + 6, true) & 0x3fff, view.getUint16(i + 8, true) & 0x3fff);
      } else if (type === "VP8L") {
        check(!size && n >= 5);
        const bits = view.getUint32(i + 1, true);
        size = dimensions(1 + (bits & 0x3fff), 1 + ((bits >>> 14) & 0x3fff));
      }
      i += n + n % 2;
      check(i <= length);
    }
    if (size) return size;
  } else if (mime === "image/jpeg") {
    check(view.getUint16(0) === 0xffd8 && view.getUint16(length - 2) === 0xffd9);
    for (let i = 2; i + 4 <= length;) {
      check(u8(i++) === 0xff);
      while (i < length && u8(i) === 0xff) i++;
      check(i + 3 <= length);
      const type = u8(i++);
      const n = view.getUint16(i);
      check(n >= 2 && i + n <= length && type !== 0xda);
      if (type >= 0xc0 && type <= 0xc3) {
        check(n >= 8);
        return dimensions(view.getUint16(i + 5), view.getUint16(i + 3));
      }
      i += n;
    }
  }
  throw new Error(invalid);
}
