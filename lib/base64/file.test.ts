import { afterEach, describe, expect, it, vi } from "vitest";
import { FileTooLargeError, readFileAsBytes, sniffImageMime } from "./file";
import { MAX_FILE_BYTES } from "./types";

describe("readFileAsBytes", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reads the full file at the 25 MiB boundary", async () => {
    const bytes = new Uint8Array(26_214_400);
    bytes[bytes.length - 1] = 0xff;
    const file = new File([bytes], "limit.bin");
    vi.stubGlobal("FileReader", class {
      result: ArrayBuffer | null = null;
      onload: (() => void) | undefined;

      readAsArrayBuffer(selected: File): void {
        void selected.arrayBuffer().then((result) => {
          this.result = result;
          this.onload?.();
        });
      }
    });

    expect(file.size).toBe(MAX_FILE_BYTES);
    const result = await readFileAsBytes(file);
    expect(result).toHaveLength(26_214_400);
    expect(result.at(-1)).toBe(0xff);
  });

  it("rejects one byte over the limit without creating a FileReader", async () => {
    const file = new File([new Uint8Array(26_214_401)], "too-large.png", { type: "image/png" });
    const createReader = vi.fn();
    vi.stubGlobal("FileReader", createReader);

    await expect(readFileAsBytes(file)).rejects.toBeInstanceOf(FileTooLargeError);
    expect(createReader).not.toHaveBeenCalled();
  });
});

describe("sniffImageMime", () => {
  it("identifies PNG magic bytes (89 50 4E 47 0D 0A 1A 0A)", () => {
    const bytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00,
    ]);
    expect(sniffImageMime(bytes)).toBe("image/png");
  });

  it("identifies JPEG magic bytes (FF D8 FF)", () => {
    const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]);
    expect(sniffImageMime(bytes)).toBe("image/jpeg");
  });

  it("identifies GIF87a magic bytes (47 49 46 38 37 61)", () => {
    const bytes = new Uint8Array([
      0x47, 0x49, 0x46, 0x38, 0x37, 0x61,
    ]);
    expect(sniffImageMime(bytes)).toBe("image/gif");
  });

  it("identifies GIF89a magic bytes (47 49 46 38 39 61)", () => {
    const bytes = new Uint8Array([
      0x47, 0x49, 0x46, 0x38, 0x39, 0x61,
    ]);
    expect(sniffImageMime(bytes)).toBe("image/gif");
  });

  it("identifies WebP magic bytes (RIFF????WEBP)", () => {
    const bytes = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    expect(sniffImageMime(bytes)).toBe("image/webp");
  });

  it("returns null for arbitrary bytes", () => {
    const bytes = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(sniffImageMime(bytes)).toBeNull();
  });

  it("returns null for an empty buffer", () => {
    expect(sniffImageMime(new Uint8Array([]))).toBeNull();
  });

  it("returns null for input shorter than the shortest magic", () => {
    expect(sniffImageMime(new Uint8Array([0xff]))).toBeNull();
  });
});
