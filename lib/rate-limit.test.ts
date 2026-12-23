import { describe, expect, it } from "vitest";

import { clientIdentifier, localRequestLimit, MemoryFixedWindow } from "./rate-limit";

function requestWith(headers: Record<string, string>): Request {
  return new Request("https://astraa.test/api/stats", { headers });
}

describe("clientIdentifier", () => {
  it("uses the first x-forwarded-for hop", () => {
    expect(
      clientIdentifier(requestWith({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" })),
    ).toBe("1.2.3.4");
  });

  it("prefers x-forwarded-for over x-real-ip", () => {
    expect(
      clientIdentifier(
        requestWith({ "x-forwarded-for": "1.2.3.4", "x-real-ip": "5.6.7.8" }),
      ),
    ).toBe("1.2.3.4");
  });

  it("falls back to x-real-ip", () => {
    expect(clientIdentifier(requestWith({ "x-real-ip": "5.6.7.8" }))).toBe("5.6.7.8");
  });

  it("falls back to the anonymous bucket without ip headers", () => {
    expect(clientIdentifier(requestWith({}))).toBe("anonymous");
  });

  it("skips an empty x-forwarded-for", () => {
    expect(
      clientIdentifier(requestWith({ "x-forwarded-for": " ", "x-real-ip": "5.6.7.8" })),
    ).toBe("5.6.7.8");
  });
});

describe("MemoryFixedWindow", () => {
  const T0 = 1_000_000;

  it("allows up to limit requests per window then blocks", () => {
    const window = new MemoryFixedWindow(3, 60_000, 100);
    expect(window.check("a", T0)).toBe(true);
    expect(window.check("a", T0 + 1)).toBe(true);
    expect(window.check("a", T0 + 2)).toBe(true);
    expect(window.check("a", T0 + 3)).toBe(false);
    expect(window.check("a", T0 + 59_999)).toBe(false);
  });

  it("resets the key after its window elapses", () => {
    const window = new MemoryFixedWindow(1, 60_000, 100);
    expect(window.check("a", T0)).toBe(true);
    expect(window.check("a", T0 + 1)).toBe(false);
    expect(window.check("a", T0 + 60_000)).toBe(true);
    expect(window.check("a", T0 + 60_001)).toBe(false);
  });

  it("tracks keys independently", () => {
    const window = new MemoryFixedWindow(1, 60_000, 100);
    expect(window.check("a", T0)).toBe(true);
    expect(window.check("b", T0)).toBe(true);
    expect(window.check("a", T0)).toBe(false);
    expect(window.check("b", T0)).toBe(false);
  });

  it("stays bounded when flooded with unique keys", () => {
    const window = new MemoryFixedWindow(1, 60_000, 10);
    for (let i = 0; i < 100; i++) {
      window.check(`ip-${i}`, T0 + i);
    }
    expect(window.size).toBe(10);
  });

  it("sweeps expired buckets before evicting live ones", () => {
    const window = new MemoryFixedWindow(1, 60_000, 3);
    window.check("old-1", T0);
    window.check("old-2", T0);
    window.check("old-3", T0);
    window.check("new", T0 + 120_000);
    expect(window.size).toBe(1);
    expect(window.check("new", T0 + 120_000)).toBe(false);
  });
});

it("limits requests per client without sharing buckets between clients", () => {
  const allow = localRequestLimit(2);
  const request = requestWith({ "x-forwarded-for": "9.9.9.9" });
  expect(allow(request)).toBe(true);
  expect(allow(request)).toBe(true);
  expect(allow(request)).toBe(false);
  expect(allow(requestWith({ "x-forwarded-for": "8.8.8.8" }))).toBe(true);
});
