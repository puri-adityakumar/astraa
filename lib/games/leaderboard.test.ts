import { describe, expect, it } from "vitest";

import { qualifies, TOP } from "./leaderboard";

const full = Array.from({ length: TOP }, (_, i) => ({ name: `P${i}`, score: 10 - i }));

describe("arcade standings", () => {
  it("requires a positive score and allows ties for unfilled places", () => {
    expect(qualifies([], 0)).toBe(false);
    expect(qualifies([], 1)).toBe(true);
    expect(qualifies(full.slice(0, -1), 3, "NEW")).toBe(true);
  });

  it("keeps incumbents on ties and only improves each existing nickname", () => {
    expect(qualifies(full, 1, "NEW")).toBe(false);
    expect(qualifies(full, 2, "NEW")).toBe(false);
    expect(qualifies(full, 3, "NEW")).toBe(true);
    expect(qualifies(full, 9, "P0")).toBe(false);
    expect(qualifies(full, 10, "P0")).toBe(false);
    expect(qualifies(full, 11, "P0")).toBe(true);
  });
});
