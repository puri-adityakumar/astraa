import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";

import { xPhoto } from "./x-photo";

afterEach(() => vi.unstubAllGlobals());

function image(data: Uint8Array, type = "image/jpeg"): Response {
  return new Response(new Uint8Array(data), { headers: { "Content-Type": type } });
}

describe("Arcade X photo lookup", () => {
  it("sends only the handle, coalesces requests and returns a stripped thumbnail", async () => {
    const original = await sharp({
      create: { width: 180, height: 240, channels: 3, background: "#76f" },
    }).jpeg().withMetadata().toBuffer();
    const fetch = vi.fn().mockResolvedValue(image(original));
    vi.stubGlobal("fetch", fetch);
    const [first, second] = await Promise.all([xPhoto("@Arcade"), xPhoto("arcade")]);
    expect(first).toBeTruthy();
    expect(second).toBe(first);
    expect(await xPhoto("arcade")).toBe(first);
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledWith("https://unavatar.io/x/arcade?fallback=false", {
      cache: "no-store", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
      signal: expect.any(AbortSignal),
    });
    const metadata = await sharp(Buffer.from(first!, "base64")).metadata();
    expect(metadata).toMatchObject({ format: "webp", width: 64, height: 64 });
    expect(metadata.exif).toBeUndefined();
  });

  it("never queries an invalid path or URL", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect(await xPhoto("x/../other")).toBeNull();
    expect(await xPhoto("https://example.com")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([403, 404, 429, 503])("caches the fallback on HTTP %i", async (status) => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status }));
    vi.stubGlobal("fetch", fetch);
    expect(await xPhoto(`test${status}`)).toBeNull();
    expect(await xPhoto(`test${status}`)).toBeNull();
    expect(fetch).toHaveBeenCalledOnce();
  });

  it("rejects invalid, oversized and non-raster bodies and contains failures", async () => {
    const svg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>");
    const fetch = vi.fn()
      .mockResolvedValueOnce(image(svg, "image/svg+xml"))
      .mockResolvedValueOnce(image(svg))
      .mockResolvedValueOnce(image(new Uint8Array(600_000)))
      .mockResolvedValueOnce(image(new Uint8Array([255, 216, ...new Uint8Array(30)])))
      .mockRejectedValueOnce(new DOMException("Timed out", "TimeoutError"));
    vi.stubGlobal("fetch", fetch);
    for (let index = 0; index < 5; index++) {
      expect(await xPhoto(`invalid${index}`)).toBeNull();
    }
    expect(fetch).toHaveBeenCalledTimes(5);
  });
});
