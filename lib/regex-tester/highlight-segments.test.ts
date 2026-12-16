import { describe, expect, it } from "vitest";
import { buildHighlightSegments } from "./highlight-segments";
import { runMatches } from "./match";

describe("buildHighlightSegments", () => {
  it.each([
    ["abc", /(?=b)/g, [1]],
    ["abc\n", /(?=.)|$/g, [0, 1, 2, 4]],
    ["abc", /(?=b)|c$/g, [1, 2]],
    ["", /^$/g, [0]],
    ["💡x", /(?=.)/gu, [0, 2]],
    ["a\t b  \n", /missing/g, []],
  ] as const)("paints %j exactly with %s", (text, regex, indices) => {
    const { results } = runMatches(regex, text);
    const segments = buildHighlightSegments(text, results);
    const painted = segments
      .map((segment) => (segment.kind === "text" ? segment.text : segment.match.full))
      .join("");

    expect(painted).toBe(text);
    expect(segments.flatMap((segment) => segment.kind === "match"
      ? [segment.match.index]
      : [])).toEqual(indices);
  });
});
