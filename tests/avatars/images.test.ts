import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { inspectImage, maxSourceBytes } from "../../lib/images/source";
import { normalizeSquare } from "../../lib/images/normalize";
import { clampCrop, maxAvatarBytes, side } from "../../lib/avatars/crop";

const image = (width = side, height = side) =>
  sharp({ create: { width, height, channels: 4, background: "#0c658a" } });
const array = (bytes: Buffer) => Uint8Array.from(bytes).buffer;

test("source headers match real JPEG, PNG, WebP, extended and lossless WebP", async () => {
  for (const format of ["jpeg", "png", "webp"] as const) {
    for (const metadata of [false, true]) {
      const photo = image(900, 678).toFormat(format);
      if (metadata) photo.withMetadata({ orientation: 6 });
      const bytes = array(await photo.toBuffer());
      assert.deepEqual(inspectImage(bytes, "image/" + format), { width: 900, height: 678 });
      assert.throws(() => inspectImage(bytes, "image/gif"));
      assert.throws(() => inspectImage(bytes.slice(0, -1), "image/" + format));
    }
  }
  assert.equal(inspectImage(array(await image().webp({ lossless: true }).toBuffer()), "image/webp").width, side);
});

test("5 MB boundary, excessive pixels, animation and malformed contents", async () => {
  const jpg = await image().jpeg().toBuffer();
  const padded = Buffer.concat([jpg.subarray(0, -2), Buffer.alloc(maxSourceBytes - jpg.length), jpg.subarray(-2)]);
  assert.equal(inspectImage(array(padded), "image/jpeg").width, side);
  assert.throws(() => inspectImage(new ArrayBuffer(maxSourceBytes + 1), "image/jpeg"), /5 MB/);
  const png = await image().png().toBuffer();
  const oversized = Buffer.from(png);
  oversized.writeUInt32BE(6000,16);
  oversized.writeUInt32BE(5000,20);
  assert.throws(() => inspectImage(array(oversized), "image/png"), /megapixels/);
  const animated = Buffer.from(png);
  animated.write("acTL", 37);
  assert.throws(() => inspectImage(array(animated), "image/png"));
  const webp = await image().withMetadata().webp().toBuffer();
  webp[20] |= 2;
  assert.throws(() => inspectImage(array(webp), "image/webp"));
  const corrupt = Buffer.from(png);
  corrupt[corrupt.indexOf("IDAT") + 5] ^= 255;
  for (const input of [jpg, oversized, animated, corrupt, Buffer.from("<svg/>"), await image(512, 511).png().toBuffer()]) {
    await assert.rejects(normalizeSquare(array(input), side, maxAvatarBytes));
  }
});

test("server re-encodes a capped 512px static WebP without source metadata", async () => {
  const source = await image().withMetadata({ orientation: 3 }).png().toBuffer();
  assert((await sharp(source).metadata()).exif);
  const result = await normalizeSquare(array(source), side, maxAvatarBytes);
  const meta = await sharp(result).metadata();
  assert.deepEqual([meta.format, meta.width, meta.height], ["webp", 512, 512]);
  assert(!meta.exif && !meta.icc && !meta.xmp && !meta.orientation && !meta.pages);
  assert(result.length <= maxAvatarBytes);
  await assert.rejects(normalizeSquare(array(source), side, 1));
});

test("drag and zoom cannot reveal empty edges", () => {
  assert.deepEqual(clampCrop({ width: 800, height: 400 }, { zoom: 0, x: -2, y: 3 }), { x: -0.25, y: 0, zoom: 1 });
  assert.deepEqual(clampCrop({ width: 400, height: 800 }, { zoom: 9, x: 1, y: -1 }), { x: 0.375, y: -0.4375, zoom: 4 });
});
