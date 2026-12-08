/**
 * Prepares a PNG or JPG for upload in the browser: checks the first bytes, then shrinks it to a JPEG under the limit.
 * The server checks every upload properly (SEC-10), so this step never blocks a small file it only failed to open:
 * some phones can't decode an image here that is still a fine PNG or JPG.
 */

export const MAX_ASSET_BYTES = 1024 * 1024;

/** Kept as is when small: a PNG screenshot keeps sharp text. JPEGs are always re-encoded, which also drops
 * camera metadata (location) and phone-specific data after the end marker that the server refuses. */
const KEEP_PNG_UNDER = 500 * 1024;

/** Longest side and quality for each try, sharpest first. */
const STEPS: Array<[number, number]> = [
  [1400, 0.8],
  [1200, 0.68],
  [1000, 0.55],
  [800, 0.45],
];

export const IMAGE_MESSAGES = {
  notImage: "Only PNG or JPG images are allowed.",
  cantOpen: "This phone couldn't open that image. Take a new screenshot and upload that one.",
  tooBig: "That image is still over 1 MB after shrinking it. Upload a screenshot instead of a photo.",
} as const;

async function imageKind(file: File): Promise<"png" | "jpeg" | null> {
  try {
    const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    if (head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "jpeg";
    const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if (head.length >= 8 && png.every((v, i) => head[i] === v)) return "png";
    return null;
  } catch {
    return null;
  }
}

type Decoded = { source: CanvasImageSource; width: number; height: number; close: () => void };

const fromBitmap = (b: ImageBitmap): Decoded => ({ source: b, width: b.width, height: b.height, close: () => b.close() });

/** Tries the usual decoder, then a smaller decode (large photos can run out of memory on phones), then <img>. */
async function decode(file: File): Promise<Decoded | null> {
  try {
    return fromBitmap(await createImageBitmap(file));
  } catch {
    // Fall through to the next decoder.
  }
  try {
    return fromBitmap(await createImageBitmap(file, { resizeWidth: 1000, resizeQuality: "medium" }));
  } catch {
    // Fall through to the next decoder.
  }
  let url: string | null = null;
  try {
    url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    await img.decode();
    const objectUrl = url;
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(objectUrl) };
  } catch {
    if (url) URL.revokeObjectURL(url);
    return null;
  }
}

async function drawJpeg(image: Decoded, maxSide: number, quality: number): Promise<Blob | null> {
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const paint = (ctx: CanvasDrawImage & CanvasRect & CanvasFillStrokeStyles) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image.source, 0, 0, width, height);
  };

  try {
    if (typeof OffscreenCanvas !== "undefined") {
      const canvas = new OffscreenCanvas(width, height);
      const ctx = canvas.getContext("2d");
      if (ctx) {
        paint(ctx);
        return await canvas.convertToBlob({ type: "image/jpeg", quality });
      }
    }
  } catch {
    // Some phones list OffscreenCanvas but can't encode with it. Use a page canvas instead.
  }
  try {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    paint(ctx);
    return await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  } catch {
    return null;
  }
}

/**
 * Returns what to upload (always at most maxBytes), or a plain message to show.
 */
export async function prepareImageUpload(file: File, maxBytes = MAX_ASSET_BYTES): Promise<Blob | string> {
  // The bytes decide, not the file's type: some Android pickers send an empty or wrong type.
  const kind = await imageKind(file);
  if (!kind) return IMAGE_MESSAGES.notImage;

  const image = await decode(file);
  if (image) {
    try {
      for (const [side, quality] of STEPS) {
        const blob = await drawJpeg(image, side, quality);
        if (!blob || blob.size > maxBytes) continue;
        return kind === "png" && file.size <= KEEP_PNG_UNDER && file.size <= blob.size ? file : blob;
      }
    } finally {
      image.close();
    }
  }

  // Couldn't open or shrink it here. A small file goes up as it is, and the server checks it.
  if (file.size <= maxBytes) return file;
  return image ? IMAGE_MESSAGES.tooBig : IMAGE_MESSAGES.cantOpen;
}
