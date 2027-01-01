import { afterEach, describe, expect, it, vi } from "vitest";
import {
  downloadImage, encodeToLimit, suggestResolution, UnsupportedImageFormat,
} from "./image-utils";
import { findQuality, parseLimitBytes } from "./size-limit";

const image = { naturalWidth: 1600, naturalHeight: 1000 } as HTMLImageElement;
const dimensions = { width: 800, height: 500 };
const options = { format: "image/webp", quality: 80 } as const;
const signal = new AbortController().signal;
const blobOfSize = (size: number) => new Blob([new Uint8Array(size)], { type: options.format });

function mockCanvas(toBlob: HTMLCanvasElement["toBlob"]) {
  const drawImage = vi.fn();
  const canvas = { width: 0, height: 0, getContext: () => ({ drawImage }), toBlob };
  vi.stubGlobal("document", { createElement: () => canvas });
  return { canvas, drawImage };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("file size limits", () => {
  it("converts decimal KB and MB to exact whole bytes without floating point rounding", () => {
    expect(parseLimitBytes({ value: "200", unit: "KB" })).toBe(200_000);
    expect(parseLimitBytes({ value: "1.001", unit: "KB" })).toBe(1001);
    expect(parseLimitBytes({ value: ".2", unit: "MB" })).toBe(200_000);
    expect(parseLimitBytes({ value: "0.0000010", unit: "MB" })).toBe(1);
    expect(parseLimitBytes({ value: "9007199254740.991", unit: "KB" }))
      .toBe(Number.MAX_SAFE_INTEGER);
  });

  it.each(["", ".", "0", "-1", "1e3", "NaN", "Infinity", "0.0009", "9007199254740.992"])(
    "rejects invalid or inexact limits: %j",
    (value) => expect(parseLimitBytes({ value, unit: "KB" })).toBeNull(),
  );

  it.each([186_000, 200_000])("accepts %i bytes and keeps the actual best blob", async (size) => {
    const winningBlob = blobOfSize(size);
    const encode = vi.fn(async (quality: number) =>
      quality === 78 ? winningBlob : blobOfSize(quality < 78 ? 120_000 : 200_001),
    );
    const result = await findQuality(encode, 200_000, signal);
    expect(encode.mock.calls.length).toBeLessThanOrEqual(7);
    expect(result.status).toBe("fits");
    if (result.status !== "fits") return;
    expect(result.quality).toBe(78);
    expect(result.blob).toBe(winningBlob);

    const link = { href: "", download: "", click: vi.fn() };
    vi.stubGlobal("document", { createElement: () => link });
    vi.stubGlobal("window", { setTimeout: vi.fn() });
    const create = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:output");
    downloadImage(result.blob, options);
    expect(create.mock.calls[0]?.[0]).toBe(winningBlob);
    expect(link.download).toBe("resized-image.webp");
    expect(link.click).toHaveBeenCalledOnce();
  });

  it("rejects an extra byte even when the display would round down to 200 KB", async () => {
    const encode = vi.fn(async () => blobOfSize(200_001));
    await expect(findQuality(encode, 200_000, signal)).resolves.toEqual({
      status: "over", smallestBytes: 200_001,
    });
    expect(encode).toHaveBeenCalledWith(1);
    expect(encode.mock.calls.length).toBeLessThanOrEqual(7);
  });

  it("suggests a smaller resolution without mutating the request or reducing below 1 px", () => {
    expect(suggestResolution(dimensions, 1_000, 4_000)).toEqual({ width: 360, height: 225 });
    expect(suggestResolution({ width: 1067, height: 1600 }, 8_000, 12_221))
      .toEqual({ width: 777, height: 1165 });
    expect(dimensions).toEqual({ width: 800, height: 500 });
    expect(suggestResolution({ width: 1, height: 2 }, 1, 100)).toEqual({ width: 1, height: 1 });
    expect(suggestResolution({ width: 1, height: 1 }, 1, 100)).toBeNull();
  });
});

describe("file size encoder", () => {
  it("draws the requested crop once and checks all candidates on the same canvas", async () => {
    const blob = blobOfSize(42);
    const toBlob = vi.fn((callback: BlobCallback) => callback(blob));
    const { drawImage, canvas } = mockCanvas(toBlob);
    const square = { width: 500, height: 500 };
    const result = await encodeToLimit(
      image, square, { ...options, centerCrop: true }, 42, signal,
    );
    expect(result).toEqual({ status: "fits", blob, quality: 100 });
    expect(drawImage).toHaveBeenCalledExactlyOnceWith(image, 300, 0, 1000, 1000, 0, 0, 500, 500);
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), "image/webp", 1);
    expect(canvas.width * canvas.height).toBe(0);
  });

  it("does not target lossless PNG or invalid byte limits", async () => {
    const toBlob = vi.fn();
    mockCanvas(toBlob);
    const png = { ...options, format: "image/png" } as const;
    await expect(encodeToLimit(image, dimensions, png, 10, signal)).rejects.toThrow();
    await expect(encodeToLimit(image, dimensions, options, 0, signal)).rejects.toThrow();
    expect(toBlob).not.toHaveBeenCalled();
  });

  it("distinguishes a browser's PNG fallback from a target that is too small", async () => {
    const { canvas } = mockCanvas((cb) => cb(new Blob(["png"], { type: "image/png" })));
    await expect(encodeToLimit(image, dimensions, options, 100, signal))
      .rejects.toBeInstanceOf(UnsupportedImageFormat);
    expect(canvas.width * canvas.height).toBe(0);
  });

  it("does not claim success on a failed encode after an earlier fit", async () => {
    const toBlob = vi.fn()
      .mockImplementationOnce((cb: BlobCallback) => cb(blobOfSize(12)))
      .mockImplementationOnce((cb: BlobCallback) => cb(null));
    const { canvas } = mockCanvas(toBlob);
    await expect(encodeToLimit(image, dimensions, options, 100, signal))
      .rejects.toThrow("requested format");
    expect(toBlob).toHaveBeenCalledTimes(2);
    expect(canvas.width * canvas.height).toBe(0);
  });

  it("drops a stale result and stops encoding when an edit supersedes the request", async () => {
    const controller = new AbortController();
    let finish!: BlobCallback;
    const toBlob = vi.fn((callback: BlobCallback) => { finish = callback; });
    const { canvas } = mockCanvas(toBlob);
    const pending = encodeToLimit(image, dimensions, options, 100, controller.signal);
    controller.abort();
    finish(blobOfSize(10));
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    expect(toBlob).toHaveBeenCalledOnce();
    expect(canvas.width * canvas.height).toBe(0);
  });
});
