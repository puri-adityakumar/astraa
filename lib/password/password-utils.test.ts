import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { generatePassword, generateMemorablePassword, generatePin } from "./password-utils";

describe("generatePassword", () => {
  it("generates password of correct length", () => {
    const result = generatePassword(16, {
      uppercase: true, lowercase: true, numbers: true, symbols: false,
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.password).toHaveLength(16);
  });
  it("includes uppercase when enabled", () => {
    const result = generatePassword(50, {
      uppercase: true, lowercase: false, numbers: false, symbols: false,
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.password).toMatch(/^[A-Z]+$/);
  });
  it("includes lowercase when enabled", () => {
    const result = generatePassword(50, {
      uppercase: false, lowercase: true, numbers: false, symbols: false,
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.password).toMatch(/^[a-z]+$/);
  });
  it("includes numbers when enabled", () => {
    const result = generatePassword(50, {
      uppercase: false, lowercase: false, numbers: true, symbols: false,
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.password).toMatch(/^[0-9]+$/);
  });
  it("fails when no character types selected", () => {
    const result = generatePassword(16, {
      uppercase: false, lowercase: false, numbers: false, symbols: false,
    });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).toContain("at least one");
  });
  it("fails when length too short for selected types", () => {
    const result = generatePassword(2, {
      uppercase: true, lowercase: true, numbers: true, symbols: true,
    });
    expect(result.success).toBe(false);
  });
  it("generates different passwords each time", () => {
    const opts = { uppercase: true, lowercase: true, numbers: true, symbols: true };
    const r1 = generatePassword(32, opts);
    const r2 = generatePassword(32, opts);
    expect(r1.success && r2.success).toBe(true);
    if (r1.success && r2.success) expect(r1.password).not.toBe(r2.password);
  });
});

describe("generatePin", () => {
  it("generates pin of correct length", () => {
    const result = generatePin(6);
    expect(result.success).toBe(true);
    if (result.success) expect(result.password).toHaveLength(6);
  });
  it("generates only digits", () => {
    const result = generatePin(10);
    expect(result.success).toBe(true);
    if (result.success) expect(result.password).toMatch(/^[0-9]+$/);
  });
});

describe("generateMemorablePassword", () => {
  // niceware v4 only accepts a Uint8Array when a browser `window` exists; the
  // generator runs in the client, so mirror that environment here.
  beforeAll(() => vi.stubGlobal("window", { Uint8Array }));
  afterAll(() => vi.unstubAllGlobals());

  it.each([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15])(
    "joins exactly %i words with hyphens",
    async (count) => {
      const result = await generateMemorablePassword(count, false);
      expect(result.success).toBe(true);
      if (result.success) expect(result.password.split("-")).toHaveLength(count);
    },
  );
  it("capitalizes every word when requested", async () => {
    const result = await generateMemorablePassword(4, true);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.password.split("-").every((word) => /^[A-Z]/.test(word))).toBe(true);
    }
  });
  it("leaves words lowercase when capitalization is off", async () => {
    const result = await generateMemorablePassword(4, false);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.password.split("-").every((word) => word === word.toLowerCase())).toBe(true);
    }
  });
  it("returns a safe failure and can generate 15 words on retry", async () => {
    const random = vi.spyOn(crypto, "getRandomValues").mockImplementationOnce(() => {
      throw new Error("Fixture: secure random unavailable");
    });
    try {
      const failure = await generateMemorablePassword(15, false);
      expect(failure.success ? null : failure).toEqual({
        success: false,
        error: "Failed to generate memorable password",
      });
      const retry = await generateMemorablePassword(15, false);
      expect(retry.success && retry.password.split("-").length).toBe(15);
    } finally {
      random.mockRestore();
    }
  });
  it("clamps the word count to the supported 2-15 range", async () => {
    const low = await generateMemorablePassword(1, false);
    expect(low.success).toBe(true);
    if (low.success) expect(low.password.split("-")).toHaveLength(2);

    const high = await generateMemorablePassword(99, false);
    expect(high.success).toBe(true);
    if (high.success) expect(high.password.split("-")).toHaveLength(15);
  });
  it("produces a different passphrase each call", async () => {
    const first = await generateMemorablePassword(6, false);
    const second = await generateMemorablePassword(6, false);
    expect(first.success && second.success).toBe(true);
    if (first.success && second.success) expect(first.password).not.toBe(second.password);
  });
});
