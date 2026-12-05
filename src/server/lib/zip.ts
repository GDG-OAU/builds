import { logServerError } from "./log";

/**
 * Zero-dependency streaming ZIP writer (PKZIP 2.0 STORE method, UTF-8 names, IEEE CRC-32).
 * Pull-based: the next file is only read when the download has taken the previous one, so Worker
 * memory stays near one file no matter how big the archive gets.
 */

export type ZipEntry = {
  name: string;
  data: Uint8Array;
  modified?: Date;
};

/** Slicing-by-8 tables: CRC-32 reads 8 bytes per step instead of 1 (several times faster on big images). */
const CRC_TABLES = (() => {
  const tables = Array.from({ length: 8 }, () => new Uint32Array(256));
  const t0 = tables[0]!;
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t0[i] = c >>> 0;
  }
  for (let i = 0; i < 256; i++) {
    for (let t = 1; t < 8; t++) tables[t]![i] = (tables[t - 1]![i]! >>> 8) ^ t0[tables[t - 1]![i]! & 0xff]!;
  }
  return tables as [Uint32Array, Uint32Array, Uint32Array, Uint32Array, Uint32Array, Uint32Array, Uint32Array, Uint32Array];
})();

export function crc32(bytes: Uint8Array): number {
  const [t0, t1, t2, t3, t4, t5, t6, t7] = CRC_TABLES;
  let c = 0xffffffff;
  let i = 0;
  const end8 = bytes.length - (bytes.length % 8);
  for (; i < end8; i += 8) {
    const a = (c ^ (bytes[i]! | (bytes[i + 1]! << 8) | (bytes[i + 2]! << 16) | (bytes[i + 3]! << 24))) >>> 0;
    c =
      t7[a & 0xff]! ^
      t6[(a >>> 8) & 0xff]! ^
      t5[(a >>> 16) & 0xff]! ^
      t4[a >>> 24]! ^
      t3[bytes[i + 4]!]! ^
      t2[bytes[i + 5]!]! ^
      t1[bytes[i + 6]!]! ^
      t0[bytes[i + 7]!]!;
  }
  for (; i < bytes.length; i++) c = t0[(c ^ bytes[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function dosDateTime(date: Date): { time: number; date: number } {
  const year = Math.max(1980, Math.min(2107, date.getUTCFullYear()));
  const time = ((date.getUTCHours() & 0x1f) << 11) | ((date.getUTCMinutes() & 0x3f) << 5) | ((date.getUTCSeconds() >> 1) & 0x1f);
  const dosDate = (((year - 1980) & 0x7f) << 9) | (((date.getUTCMonth() + 1) & 0x0f) << 5) | (date.getUTCDate() & 0x1f);
  return { time, date: dosDate };
}

const enc = new TextEncoder();
/** Classic ZIP stores counts in 16 bits and offsets in 32 bits. Past that it would need ZIP64. */
const MAX_ENTRIES = 0xffff;
const MAX_OFFSET = 0xffffffff;

type Central = { name: Uint8Array; crc: number; size: number; offset: number; time: number; date: number };

function localHeader(name: Uint8Array, crc: number, size: number, time: number, date: number): Uint8Array {
  const local = new Uint8Array(30 + name.length);
  const view = new DataView(local.buffer);
  view.setUint32(0, 0x04034b50, true);
  view.setUint16(4, 20, true);
  view.setUint16(6, 0x0800, true);
  view.setUint16(8, 0, true);
  view.setUint16(10, time, true);
  view.setUint16(12, date, true);
  view.setUint32(14, crc, true);
  view.setUint32(18, size, true);
  view.setUint32(22, size, true);
  view.setUint16(26, name.length, true);
  view.setUint16(28, 0, true);
  local.set(name, 30);
  return local;
}

function centralDirectory(central: Central[], cdStart: number): Uint8Array {
  const size = central.reduce((n, item) => n + 46 + item.name.length, 0);
  const out = new Uint8Array(size + 22);
  const view = new DataView(out.buffer);
  let p = 0;
  for (const item of central) {
    view.setUint32(p, 0x02014b50, true);
    view.setUint16(p + 4, 20, true);
    view.setUint16(p + 6, 20, true);
    view.setUint16(p + 8, 0x0800, true);
    view.setUint16(p + 10, 0, true);
    view.setUint16(p + 12, item.time, true);
    view.setUint16(p + 14, item.date, true);
    view.setUint32(p + 16, item.crc, true);
    view.setUint32(p + 20, item.size, true);
    view.setUint32(p + 24, item.size, true);
    view.setUint16(p + 28, item.name.length, true);
    view.setUint32(p + 42, item.offset, true);
    out.set(item.name, p + 46);
    p += 46 + item.name.length;
  }
  view.setUint32(p, 0x06054b50, true);
  view.setUint16(p + 8, central.length, true);
  view.setUint16(p + 10, central.length, true);
  view.setUint32(p + 12, size, true);
  view.setUint32(p + 16, cdStart, true);
  return out;
}

export function createZipStream(entries: AsyncIterable<ZipEntry> | Iterable<ZipEntry>): ReadableStream<Uint8Array> {
  const iterator: AsyncIterator<ZipEntry> | Iterator<ZipEntry> =
    Symbol.asyncIterator in entries ? entries[Symbol.asyncIterator]() : entries[Symbol.iterator]();
  const central: Central[] = [];
  let offset = 0;

  return new ReadableStream<Uint8Array>(
    {
      async pull(controller) {
        try {
          const step = await iterator.next();
          if (step.done) {
            controller.enqueue(centralDirectory(central, offset));
            controller.close();
            return;
          }
          const entry = step.value;
          if (central.length >= MAX_ENTRIES) throw new Error("zip: too many entries");
          // Names come from our own safe slugs; a leading slash or ".." would still never be written.
          const name = enc.encode(entry.name.replace(/^\/+/, "").replaceAll("../", ""));
          const size = entry.data.byteLength;
          const crc = crc32(entry.data);
          const { time, date } = dosDateTime(entry.modified ?? new Date());
          const local = localHeader(name, crc, size, time, date);
          if (offset + local.byteLength + size > MAX_OFFSET) throw new Error("zip: archive too large");

          controller.enqueue(local);
          if (size > 0) controller.enqueue(entry.data);
          central.push({ name, crc, size, offset, time, date });
          offset += local.byteLength + size;
        } catch (err) {
          // A broken archive must fail loudly, never arrive as a silently truncated file.
          logServerError("zip", "export stream failed", err, { entries: central.length });
          controller.error(err);
        }
      },
      async cancel() {
        await iterator.return?.();
      },
    },
    { highWaterMark: 1 },
  );
}
