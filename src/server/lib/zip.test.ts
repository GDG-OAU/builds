import { describe, expect, it } from "vitest";
import { crc32, createZipStream } from "./zip";

const enc = new TextEncoder();

async function collect(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  let total = 0;
  for await (const chunk of stream) {
    chunks.push(chunk);
    total += chunk.byteLength;
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

describe("zip archive writer", () => {
  it("computes standard IEEE CRC-32", () => {
    expect(crc32(enc.encode("123456789"))).toBe(0xcbf43926);
    expect(crc32(new Uint8Array())).toBe(0);
  });

  it("streams a valid PKZIP archive with local headers, central directory and EOCD", async () => {
    const bytes = await collect(
      createZipStream([
        { name: "export/README.txt", data: enc.encode("Hello GDG OAU!") },
        { name: "export/teams/001-oduduwa/team.json", data: enc.encode('{"team":"Oduduwa"}') },
      ]),
    );
    const view = new DataView(bytes.buffer);
    // Starts with Local File Header signature PK\x03\x04
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    // Ends with End of Central Directory signature PK\x05\x06 and entry count = 2
    const eocdOffset = bytes.byteLength - 22;
    expect(view.getUint32(eocdOffset, true)).toBe(0x06054b50);
    expect(view.getUint16(eocdOffset + 8, true)).toBe(2);
    expect(view.getUint16(eocdOffset + 10, true)).toBe(2);
    // Central directory starts with PK\x01\x02
    const cdOffset = view.getUint32(eocdOffset + 16, true);
    expect(view.getUint32(cdOffset, true)).toBe(0x02014b50);
  });

  it("matches a plain bytewise CRC-32 on random data of every length", () => {
    const reference = (bytes: Uint8Array) => {
      let c = 0xffffffff;
      for (const b of bytes) {
        c ^= b;
        for (let k = 0; k < 8; k++) c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      return (c ^ 0xffffffff) >>> 0;
    };
    for (let len = 0; len < 70; len++) {
      const data = crypto.getRandomValues(new Uint8Array(len));
      expect(crc32(data)).toBe(reference(data));
    }
    const big = crypto.getRandomValues(new Uint8Array(60_000));
    expect(crc32(big)).toBe(reference(big));
  });

  it("only reads the next file when the download asks for it", async () => {
    let produced = 0;
    async function* files() {
      for (let i = 0; i < 5; i++) {
        produced += 1;
        yield { name: `f${i}.txt`, data: enc.encode(`file ${i}`) };
      }
    }
    const reader = createZipStream(files()).getReader();
    await reader.read();
    await reader.read();
    expect(produced).toBeLessThanOrEqual(2);
    await reader.cancel();
  });

  it("stops the file source when the download is cancelled", async () => {
    let closed = false;
    async function* files() {
      try {
        for (let i = 0; ; i++) yield { name: `f${i}.txt`, data: enc.encode("x") };
      } finally {
        closed = true;
      }
    }
    const reader = createZipStream(files()).getReader();
    await reader.read();
    await reader.cancel();
    expect(closed).toBe(true);
  });

  it("never writes absolute or parent paths", async () => {
    const bytes = await collect(createZipStream([{ name: "/../../etc/../evil.txt", data: enc.encode("x") }]));
    const nameLength = new DataView(bytes.buffer).getUint16(26, true);
    const name = new TextDecoder().decode(bytes.subarray(30, 30 + nameLength));
    expect(name).toBe("etc/evil.txt");
  });

  it("fails the download when a file can't be read, instead of sending a cut-off archive", async () => {
    async function* files() {
      yield { name: "ok.txt", data: enc.encode("ok") };
      throw new Error("R2 down");
    }
    await expect(collect(createZipStream(files()))).rejects.toThrow("R2 down");
  });
});
