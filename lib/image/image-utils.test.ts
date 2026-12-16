import { afterEach, describe, expect, it, vi } from "vitest";
import { editDimensions, encodeImage, MAX_IMAGE_EDGE, validateDimensions } from "./image-utils";
import type { ImageOptions } from "./types";

describe("image resize dimensions", () => {
  it.each(["", "0", "-1", "1.5", "NaN", "Infinity", "1e30", String(MAX_IMAGE_EDGE + 1)])(
    "does not allow %j to be exported",
    (width) => {
      expect(validateDimensions({ width, height: "20" })).toEqual({
        dimensions: null,
        invalidWidth: true,
        invalidHeight: false,
        tooManyPixels: false,
      });
    },
  );

  it("limits area even when each side is within range", () => {
    expect(validateDimensions({ width: "8192", height: "8192" }).dimensions).toEqual({
      width: 8192, height: 8192,
    });
    expect(validateDimensions({ width: "8192", height: "8193" })).toEqual({
      dimensions: null, invalidWidth: false, invalidHeight: false, tooManyPixels: true,
    });
  });

  it("updates the opposite axis only for a valid locked edit", () => {
    const size = { width: 40, height: 20 };
    const input = { width: "40", height: "20" };
    expect(editDimensions(input, "width", "20", size, true)).toEqual({ width: "20", height: "10" });
    expect(editDimensions(input, "height", "15", size, true))
      .toEqual({ width: "30", height: "15" });
    expect(editDimensions(input, "width", "", size, true)).toEqual({ width: "", height: "20" });
    expect(editDimensions(input, "height", "15", size, false))
      .toEqual({ width: "40", height: "15" });
  });

  it("rounds to the nearest nonzero pixel and validates the calculated axis", () => {
    expect(editDimensions(
      { width: "40", height: "1" }, "width", "1", { width: 40, height: 1 }, true,
    )).toEqual({ width: "1", height: "1" });
    const next = editDimensions(
      { width: "40", height: "20" }, "height", "10000", { width: 40, height: 20 }, true,
    );
    expect(validateDimensions(next).invalidWidth).toBe(true);
    expect(validateDimensions(next).dimensions).toBeNull();
  });
});

describe("image encoder", () => {
  const dimensions = { width: 20, height: 10 };
  const options: ImageOptions = { format: "image/webp", quality: 68 };
  const image = {} as HTMLImageElement;

  function mockCanvas(blob: Blob | null) {
    const drawImage = vi.fn();
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn((): { drawImage: typeof drawImage } | null => ({ drawImage })),
      toBlob: vi.fn((callback: BlobCallback) => callback(blob)),
    };
    vi.stubGlobal("document", { createElement: () => canvas });
    return { canvas, drawImage };
  }

  afterEach(() => vi.unstubAllGlobals());

  it("passes actual output geometry, format and quality to the encoder", async () => {
    const blob = new Blob(["webp payload"], { type: "image/webp" });
    const { canvas, drawImage } = mockCanvas(blob);
    await expect(encodeImage(image, dimensions, options)).resolves.toBe(blob);
    expect(drawImage).toHaveBeenCalledWith(image, 0, 0, 20, 10);
    expect(canvas.toBlob).toHaveBeenCalledWith(expect.any(Function), "image/webp", 0.68);
    expect(canvas.width * canvas.height).toBe(0);
  });

  it.each([
    null,
    new Blob([], { type: "image/webp" }),
    new Blob(["fallback"], { type: "image/png" }),
  ])(
    "rejects missing, empty and wrong-format results",
    async (blob) => {
      const { canvas } = mockCanvas(blob);
      await expect(encodeImage(image, dimensions, options)).rejects.toThrow("requested format");
      expect(canvas.width * canvas.height).toBe(0);
    },
  );

  it("rejects a missing canvas context rather than reporting an export", async () => {
    const { canvas } = mockCanvas(null);
    canvas.getContext.mockReturnValue(null);
    await expect(encodeImage(image, dimensions, options)).rejects.toThrow("Canvas is unavailable");
  });
});
