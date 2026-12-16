import { describe, expect, it } from "vitest";
import { convertAmount, isUsableRate, parseConversionAmount } from "./conversion";

describe("parseConversionAmount", () => {
  it.each(["", " ", "-", "invalid", "Infinity", "1e309"])("rejects %j", (value) => {
    expect(parseConversionAmount(value)).toBeNull();
  });

  it.each([
    ["0", 0],
    ["-12.5", -12.5],
    [" 001.20 ", 1.2],
    ["3e-2", 0.03],
  ] as const)("parses %j as %s", (input, amount) => {
    expect(parseConversionAmount(input)).toBe(amount);
  });
});

describe("convertAmount", () => {
  it("keeps fiat precision, including zero and matching currencies", () => {
    expect(convertAmount(100, 0.8, "fiat")).toBe("80.00");
    expect(convertAmount(100, 1.25, "fiat")).toBe("125.00");
    expect(convertAmount(0, 0.8, "fiat")).toBe("0.00");
    expect(convertAmount(-1, 1, "fiat")).toBe("-1.00");
  });

  it("keeps six decimals for crypto and does not round the rate first", () => {
    expect(convertAmount(0.03, 60_000, "crypto")).toBe("1800.000000");
    expect(convertAmount(2, 0.0000004, "crypto")).toBe("0.000001");
    expect(convertAmount(1, 0, "crypto")).toBe("0.000000");
  });

  it.each([null, NaN, Infinity, -1])("rejects invalid rates: %s", (rate) => {
    expect(convertAmount(1, rate, "fiat")).toBeNull();
  });

  it("rejects overflow instead of displaying Infinity", () => {
    expect(convertAmount(1e308, 2, "fiat")).toBeNull();
  });

  it("does not accept numeric strings from a rate provider", () => {
    expect(isUsableRate("0.8")).toBe(false);
  });
});
