import { describe, expect, it } from "vitest";

import { attempt, beginRun, verifyRun } from "./run";

describe("Word Search replays", () => {
  it.each([
    "0or1m2n0l1p", "13r2nasvzew", "29xgv7a4o03",
    "36ubq151tay", "47zjm0oos25", "5045phwas4j",
  ])("replays curated board %s without a time limit", (moves) => {
    expect(verifyRun(0, moves, 0)).toBe(1000);
    expect(verifyRun(1234, moves, 86_400_000)).toBe(1000);
  });

  it("deducts misses and repeats from the next find only", () => {
    expect(verifyRun(0, "00108orrom12n0l1p", 500)).toBe(925);
    expect(verifyRun(0, "0ororororor", 500)).toBeNull();
  });

  it("accepts unlimited misses without accumulating unbounded replay data", () => {
    let run = beginRun(0);
    for (const [first, last] of [[24, 27], [1, 22], [2, 23], [0, 21], [1, 25]] as const) {
      for (let i = 0; i < 100; i++) run = attempt(run, 0, 1).run;
      run = attempt(run, first, last).run;
    }
    expect(run.score).toBe(500);
    expect(run.moves).toHaveLength(51);
    expect(verifyRun(0, run.moves, 99999)).toBe(run.score);
  });

  it.each([
    "", "0", "0or1m2n0l", "6or1m2n0l1p", "0or1m2n0l1", "0or1m2n0l1p01",
    "000or1m2n0l1p", "0%r1m2n0l1p", "0OR1m2n0l1p", "00101010101or1m2n0l1p",
    "001".repeat(10000),
  ])("rejects malformed, unfinished or noncanonical input %#", (moves) => {
    expect(verifyRun(0, moves, 5000)).toBeNull();
  });
});
