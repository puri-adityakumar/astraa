import { existsSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

import { availableGames } from "@/lib/games";
import { tools } from "@/lib/tools";
import { runInput } from "@/lib/terminal/registry";
import { PROMPT_EXAMPLES, countWord, gameShots, toolTiles } from "./landing";

vi.mock("@/lib/regex-tester/redos-client", async () => {
  const { runMatches } = await import("@/lib/regex-tester/match");
  return {
    runMatchesSafe: (pattern: string, flags: string, input: string) =>
      Promise.resolve({ ...runMatches(new RegExp(pattern, flags), input), hardTimeout: false }),
  };
});

describe("landing content", () => {
  it("has a labelled tile for every live tool", () => {
    const tiles = toolTiles();
    expect(tiles.map(({ path }) => path)).toEqual(
      tools.filter((tool) => !tool.comingSoon).map(({ path }) => path),
    );
    for (const { path, note } of tiles) expect(note, path).not.toBe("");
  });

  it("has a caption, alt text and screenshot for every playable game", () => {
    const shots = gameShots();
    expect(shots).toHaveLength(availableGames().length);
    for (const { path, note, alt, name, image } of shots) {
      expect(note, path).not.toBe("");
      expect(alt, path).not.toBe(name);
      expect(existsSync(new URL(`../../public${image}`, import.meta.url)), image).toBe(true);
    }
  });

  it.each(PROMPT_EXAMPLES)("answers the example %s inline", async (example) => {
    const result = await runInput(example, "foldout");
    expect(result?.type).toBe("answer");
    const output = result?.type === "answer" ? result.output : [];
    expect(output.length).toBeGreaterThan(0);
    expect(output.some(({ type }) => type === "error")).toBe(false);
  });

  it("spells headline counts", () => {
    expect(countWord(14)).toBe("Fourteen");
    expect(countWord(6)).toBe("Six");
    expect(countWord(21)).toBe("21");
  });
});
