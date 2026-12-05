import { crc32 } from "./zip";

/**
 * Strict server-side image validation shared by private R2 upload routes (signup proofs, project screenshots).
 * Accepts ONLY genuine PNG or JPEG files (SEC-10): every PNG chunk is walked and its CRC checked, every JPEG
 * segment up to the image data is walked, nothing may follow the end marker, and all metadata (text chunks,
 * EXIF, comments) is scanned for HTML, SVG, script or PHP.
 * Compressed pixel data is not scanned: those bytes are random, so a marker search there would reject about
 * one real photo in 500 while finding nothing an attacker could use (files are served with nosniff + sandbox).
 */

export type UploadedImage = { bytes: ArrayBuffer; type: "image/jpeg" | "image/png" };

const EXT: Record<UploadedImage["type"], string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
};

const MARKERS = ["<script", "<?php", "<!doctype", "<svg", "<html", "<iframe"].map((m) => new TextEncoder().encode(m));

/** One pass over the range; only bytes after a "<" are compared, case-insensitively. */
function hasPolyglotMarker(b: Uint8Array, start: number, end: number): boolean {
  for (let i = start; i < end; i++) {
    if (b[i] !== 0x3c) continue;
    for (const marker of MARKERS) {
      if (i + marker.length > end) continue;
      let j = 1;
      while (j < marker.length && (b[i + j]! | 0x20) === marker[j]) j++;
      if (j === marker.length) return true;
    }
  }
  return false;
}

const u32 = (b: Uint8Array, p: number) => ((b[p]! << 24) | (b[p + 1]! << 16) | (b[p + 2]! << 8) | b[p + 3]!) >>> 0;
const u16 = (b: Uint8Array, p: number) => (b[p]! << 8) | b[p + 1]!;
const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const isLetter = (x: number) => (x >= 0x41 && x <= 0x5a) || (x >= 0x61 && x <= 0x7a);

function isValidPng(b: Uint8Array): boolean {
  if (b.length < 8 + 25 + 12 + 12 || PNG_SIG.some((v, i) => b[i] !== v)) return false;
  let p = 8;
  let first = true;
  let sawData = false;
  while (p + 12 <= b.length) {
    const length = u32(b, p);
    if (length > 0x7fffffff || p + 12 + length > b.length) return false;
    const t0 = b[p + 4]!;
    const t1 = b[p + 5]!;
    const t2 = b[p + 6]!;
    const t3 = b[p + 7]!;
    if (!isLetter(t0) || !isLetter(t1) || !isLetter(t2) || !isLetter(t3)) return false;
    const type = String.fromCharCode(t0, t1, t2, t3);
    if (first && (type !== "IHDR" || length !== 13)) return false;
    first = false;
    if (crc32(b.subarray(p + 4, p + 8 + length)) !== u32(b, p + 8 + length)) return false;

    if (type === "IEND") return length === 0 && sawData && p + 12 === b.length;
    if (type === "IDAT") sawData = true;
    else if (hasPolyglotMarker(b, p + 8, p + 8 + length)) return false;
    p += 12 + length;
  }
  return false;
}

/** Start-of-frame markers (C0..CF except DHT C4, JPG C8 and DAC CC). */
const isStartOfFrame = (m: number) => m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc;

function isValidJpeg(b: Uint8Array): boolean {
  if (b.length < 16 || b[0] !== 0xff || b[1] !== 0xd8) return false;
  let p = 2;
  let sawFrame = false;
  while (p + 4 <= b.length) {
    if (b[p] !== 0xff) return false;
    const marker = b[p + 1]!;
    if (marker === 0xff) {
      p += 1;
      continue;
    }
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x00) return false;
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      p += 2;
      continue;
    }
    const length = u16(b, p + 2);
    if (length < 2 || p + 2 + length > b.length) return false;
    if (isStartOfFrame(marker)) sawFrame = true;
    if (marker === 0xda) {
      if (!sawFrame) return false;
      // Image data runs to the end. It must close with EOI; encoders may pad a few zero bytes after it.
      let end = b.length;
      while (end > p + 2 + length && b.length - end < 8 && b[end - 1] === 0x00) end -= 1;
      return end - 2 >= p + 2 + length && b[end - 2] === 0xff && b[end - 1] === 0xd9;
    }
    if (hasPolyglotMarker(b, p + 4, p + 2 + length)) return false;
    p += 2 + length;
  }
  return false;
}

/**
 * Trusts only the file's real binary structure, never its filename or MIME header,
 * so renamed HTML, SVG, scripts, or polyglot files cannot be stored or served as images.
 */
export function sniffImage(bytes: ArrayBuffer): UploadedImage["type"] | null {
  const b = new Uint8Array(bytes);
  if (isValidPng(b)) return "image/png";
  if (isValidJpeg(b)) return "image/jpeg";
  return null;
}

export async function readUploadedImage(value: unknown, maxBytes: number): Promise<UploadedImage | null> {
  if (!(value instanceof File) || value.size === 0 || value.size > maxBytes) return null;
  const bytes = await value.arrayBuffer();
  if (bytes.byteLength > maxBytes) return null;
  const type = sniffImage(bytes);
  return type ? { bytes, type } : null;
}

export function imageExtension(type: UploadedImage["type"]): string {
  return EXT[type];
}

export async function putUploadedImage(bucket: R2Bucket, key: string, file: UploadedImage): Promise<void> {
  await bucket.put(key, file.bytes, { httpMetadata: { contentType: file.type } });
}

export function safeImageHeaders(contentType: string): Headers {
  const headers = new Headers();
  headers.set("Content-Type", contentType);
  headers.set("Cache-Control", "private, no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Content-Security-Policy", "default-src 'none'; sandbox");
  headers.set("Content-Disposition", "inline");
  headers.set("Cross-Origin-Resource-Policy", "same-origin");
  return headers;
}
