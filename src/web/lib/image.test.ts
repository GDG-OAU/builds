import { afterEach, describe, expect, it, vi } from "vitest";
import { IMAGE_MESSAGES, prepareImageUpload } from "./image";

const JPEG_HEAD = [0xff, 0xd8, 0xff, 0xe0];
const PNG_HEAD = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function fileOf(head: number[], size: number, type = "image/jpeg") {
  const bytes = new Uint8Array(size);
  bytes.set(head);
  return new File([bytes], "20134.jpg", { type });
}

/** A fake decoder and canvas, so the shrinking path runs outside a browser. */
function fakeBrowser(opts: { failFullDecode?: boolean; encodedSize: number }) {
  const draws: Array<[number, number]> = [];
  const decodes: unknown[] = [];
  vi.stubGlobal("createImageBitmap", async (_file: Blob, options?: { resizeWidth?: number }) => {
    decodes.push(options ?? null);
    if (opts.failFullDecode && !options) throw new Error("decode failed");
    const width = options?.resizeWidth ?? 4000;
    return { width, height: Math.round(width * 0.75), close: () => {} };
  });
  vi.stubGlobal(
    "OffscreenCanvas",
    class {
      getContext() {
        return { fillStyle: "", fillRect: () => {}, drawImage: (_s: unknown, _x: number, _y: number, w: number, h: number) => draws.push([w, h]) };
      }
      async convertToBlob() {
        return new Blob([new Uint8Array(opts.encodedSize)], { type: "image/jpeg" });
      }
    },
  );
  return { draws, decodes };
}

describe("prepareImageUpload", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("refuses files that aren't PNG or JPG by their bytes", async () => {
    expect(await prepareImageUpload(fileOf([0x3c, 0x73, 0x76, 0x67], 2000, "image/jpeg"))).toBe(IMAGE_MESSAGES.notImage);
  });

  it("sends a small JPG as it is when this phone can't open it, so the server decides", async () => {
    const file = fileOf(JPEG_HEAD, 300 * 1024);
    expect(await prepareImageUpload(file)).toBe(file);
  });

  it("trusts the bytes when the picker gives no file type", async () => {
    const file = fileOf(JPEG_HEAD, 300 * 1024, "");
    expect(await prepareImageUpload(file)).toBe(file);
  });

  it("asks for a new screenshot when a big image can't be opened", async () => {
    expect(await prepareImageUpload(fileOf(JPEG_HEAD, 3 * 1024 * 1024))).toBe(IMAGE_MESSAGES.cantOpen);
  });

  it("shrinks a big photo to a JPEG with its longest side at 1400", async () => {
    const { draws } = fakeBrowser({ encodedSize: 200 * 1024 });
    const result = await prepareImageUpload(fileOf(JPEG_HEAD, 4 * 1024 * 1024));
    expect(result).toBeInstanceOf(Blob);
    expect((result as Blob).size).toBe(200 * 1024);
    expect(draws[0]).toEqual([1400, 1050]);
  });

  it("decodes at a smaller size when the full decode fails", async () => {
    const { decodes } = fakeBrowser({ failFullDecode: true, encodedSize: 150 * 1024 });
    const result = await prepareImageUpload(fileOf(JPEG_HEAD, 4 * 1024 * 1024));
    expect((result as Blob).size).toBe(150 * 1024);
    expect(decodes).toEqual([null, { resizeWidth: 1000, resizeQuality: "medium" }]);
  });

  it("re-encodes a small JPG but keeps a small PNG for sharp text", async () => {
    fakeBrowser({ encodedSize: 400 * 1024 });
    const jpg = fileOf(JPEG_HEAD, 300 * 1024);
    expect(await prepareImageUpload(jpg)).not.toBe(jpg);
    const png = fileOf(PNG_HEAD, 300 * 1024, "image/png");
    expect(await prepareImageUpload(png)).toBe(png);
  });

  it("says the image is too big when even the smallest try is over the limit", async () => {
    fakeBrowser({ encodedSize: 2 * 1024 * 1024 });
    expect(await prepareImageUpload(fileOf(JPEG_HEAD, 3 * 1024 * 1024))).toBe(IMAGE_MESSAGES.tooBig);
  });
});
