import { beforeEach, describe, expect, it, vi } from "vitest";
import { currencyCommand, runCurrency } from "@/lib/terminal/commands/currency";
import { getExchangeRate, getCryptoPrice } from "@/lib/api";
import type { CommandContext } from "@/lib/terminal/types";

vi.mock("@/lib/api", () => ({
  getExchangeRate: vi.fn(),
  getCryptoPrice: vi.fn(),
}));

/**
 * The rate fetcher is injected so tests never touch the network. The real
 * command wires lib/api's getExchangeRate (keyless, with its own fallback).
 */
const fetchRate = vi.fn<(from: string, to: string) => Promise<number | null>>();

function run(args: string) {
  return runCurrency(args, fetchRate);
}

const ctx: CommandContext = { theme: "auto", commands: [] };

describe("runCurrency (injected fetcher)", () => {
  beforeEach(() => {
    fetchRate.mockReset();
  });

  it("opens the workspace only on the standalone flag and does not fetch", async () => {
    await expect(run(" --open  ")).resolves.toEqual({ type: "open", slug: "currency" });
    await expect(run("--open data")).resolves.toMatchObject({ type: "answer" });
    expect(fetchRate).not.toHaveBeenCalled();
  });

  it.each(["", "   ", "help", "--HELP"])("gives inline usage for %j without fetching", async (input) => {
    await expect(run(input)).resolves.toEqual({
      type: "answer",
      output: [
        { type: "text", text: "Use fiat codes, e.g. /currency 100 USD to EUR." },
        { type: "text", text: "For comparisons, swaps, or crypto-to-fiat, use /currency --open." },
      ],
    });
    expect(fetchRate).not.toHaveBeenCalled();
  });

  it("answers a fiat conversion inline with 2 decimals", async () => {
    fetchRate.mockResolvedValue(0.9231);
    const result = await run("100 usd to eur");
    expect(fetchRate).toHaveBeenCalledWith("USD", "EUR");
    expect(result).toEqual({
      type: "answer",
      output: [{ type: "text", text: "100 USD = 92.31 EUR" }],
    });
  });

  it("keeps the trailing zero of a 2-decimal result", async () => {
    fetchRate.mockResolvedValue(1.5);
    const result = await run("1 usd to eur");
    expect(result).toEqual({
      type: "answer",
      output: [{ type: "text", text: "1 USD = 1.50 EUR" }],
    });
  });

  it("canonicalises code case but not the echoed amount", async () => {
    fetchRate.mockResolvedValue(187.123);
    const result = await run("250 gBp To jPy");
    expect(fetchRate).toHaveBeenCalledWith("GBP", "JPY");
    expect(result).toEqual({
      type: "answer",
      output: [{ type: "text", text: "250 GBP = 46780.75 JPY" }],
    });
  });

  it("answers a second fiat pair from the 25-code list", async () => {
    fetchRate.mockResolvedValue(0.665);
    const result = await run("42 EUR to USD");
    expect(fetchRate).toHaveBeenCalledWith("EUR", "USD");
    expect(result).toEqual({
      type: "answer",
      output: [{ type: "text", text: "42 EUR = 27.93 USD" }],
    });
  });

  it.each(["1 btc to usd", "1 BtC to USD"])("explains how to quote %j without fetching", async (input) => {
    await expect(run(input)).resolves.toEqual({
      type: "answer",
      output: [{
        type: "error",
        text: "For crypto-to-fiat, run /currency --open, select Cryptocurrency, then set BTC and USD.",
      }],
    });
    expect(fetchRate).not.toHaveBeenCalled();
  });

  it("recognises XNO as a crypto code in both directions without fetching", async () => {
    await expect(run("1 xno to usd")).resolves.toEqual({
      type: "answer",
      output: [{
        type: "error",
        text:
          "For crypto-to-fiat, run /currency --open, select Cryptocurrency, then set XNO and USD.",
      }],
    });
    await expect(run("100 usd to xno")).resolves.toMatchObject({
      type: "answer",
      output: [{ type: "error", text: expect.stringContaining("only quotes crypto into fiat") }],
    });
    expect(fetchRate).not.toHaveBeenCalled();
  });

  it.each(["100 usd to eth", "1 btc to eth"])("explains the supported direction for %j", async (input) => {
    await expect(run(input)).resolves.toMatchObject({
      type: "answer",
      output: [{ type: "error", text: expect.stringContaining("only quotes crypto into fiat") }],
    });
    expect(fetchRate).not.toHaveBeenCalled();
  });

  it.each([
    ["100 xyz to eur", "Unknown currency code"],
    ["100 usd to zorp", "Unknown currency code"],
    ["1 btc to zorp", "Unknown currency code"],
    ["abc usd to eur", "numeric amount"],
    ["lots usd to eur", "numeric amount"],
    ["usd to eur", "source code"],
    ["100 usd eur", "source code"],
    ["100 usd into eur", "source code"],
    ["100 usd to eur extra", "source code"],
  ])("shows useful inline feedback for malformed input %j", async (input, reason) => {
    await expect(run(input)).resolves.toMatchObject({
      type: "answer",
      output: [{ type: "error", text: expect.stringContaining(reason) }],
    });
    expect(fetchRate).not.toHaveBeenCalled();
  });

  it.each([null, -1, NaN, Infinity])("gives an inline error for an unusable rate %s", async (rate) => {
    fetchRate.mockResolvedValue(rate);
    await expect(run("100 usd to eur")).resolves.toMatchObject({
      type: "answer",
      output: [{ type: "error", text: expect.stringContaining("No usable USD → EUR quote") }],
    });
  });

  it("reports provider failure inline", async () => {
    fetchRate.mockRejectedValue(new Error("offline"));
    await expect(run("100 usd to eur")).resolves.toMatchObject({
      type: "answer",
      output: [{ type: "error", text: expect.stringContaining("Check your connection") }],
    });
  });

  it("bounds a stalled provider and accepts the next command", async () => {
    vi.useFakeTimers();
    try {
      fetchRate.mockReturnValueOnce(new Promise(() => {})).mockResolvedValueOnce(1.5);
      const result = run("100 usd to eur");
      await vi.advanceTimersByTimeAsync(8000);
      await expect(result).resolves.toEqual({
        type: "answer",
        output: [{ type: "error", text: "The USD → EUR quote timed out. Try again." }],
      });
      await expect(run("1 usd to eur")).resolves.toMatchObject({
        type: "answer",
        output: [{ type: "text", text: "1 USD = 1.50 EUR" }],
      });
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not show Infinity when the conversion overflows", async () => {
    fetchRate.mockResolvedValue(10);
    await expect(run("1e308 usd to eur")).resolves.toEqual({
      type: "answer",
      output: [{
        type: "error",
        text: "The conversion exceeds the supported number range. Try a smaller amount.",
      }],
    });
  });
});

describe("currencyCommand", () => {
  it("is registered under the currency slug with the fx alias", () => {
    expect(currencyCommand.name).toBe("currency");
    expect(currencyCommand.aliases).toContain("fx");
    expect(currencyCommand.slug).toBe("currency");
    expect(currencyCommand.status).toBe("live");
  });

  it("wires the real getExchangeRate for fiat pairs", async () => {
    vi.mocked(getExchangeRate).mockResolvedValue(0.9231);
    const result = await currencyCommand.run("100 usd to eur", ctx);
    expect(getExchangeRate).toHaveBeenCalledWith("USD", "EUR");
    expect(result).toEqual({
      type: "answer",
      output: [{ type: "text", text: "100 USD = 92.31 EUR" }],
    });
  });

  it("never calls getCryptoPrice — even for crypto codes", async () => {
    vi.mocked(getCryptoPrice).mockClear();
    vi.mocked(getExchangeRate).mockClear();
    const result = await currencyCommand.run("1 btc to usd", ctx);
    expect(result.type).toBe("answer");
    expect(getCryptoPrice).not.toHaveBeenCalled();
    expect(getExchangeRate).not.toHaveBeenCalled();
  });
});
