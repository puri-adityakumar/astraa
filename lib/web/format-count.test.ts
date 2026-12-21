import { describe, expect, it } from "vitest";
import { formatCount } from "./format-count";

describe("formatCount", () => {
  it.each([
    [0, "0"],
    [42, "42"],
    [999, "999"],
    [1_000, "1K"],
    [1_250, "1.3K"],
    [12_000, "12K"],
    [1_000_000, "1M"],
    [2_540_000, "2.5M"],
  ])("formats %d as %s", (value, expected) => {
    expect(formatCount(value)).toBe(expected);
  });
});
