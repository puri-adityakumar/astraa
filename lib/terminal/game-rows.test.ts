import { describe, expect, it } from "vitest";
import { games } from "@/lib/games";
import { gameRows } from "./game-rows";

describe("terminal game rows", () => {
  it("handles an empty registry", () => {
    expect(gameRows([])).toEqual([]);
  });

  it("keeps names, routes and order while normalizing availability", () => {
    const entries = [
      { name: "Soon", path: "/arcade/soon", comingSoon: true },
      { name: "Live", path: "/arcade/live", comingSoon: false },
      { name: "Default", path: "/arcade/default" },
    ];
    const original = structuredClone(entries);

    expect(gameRows(entries)).toEqual([
      { name: "Soon", path: "/arcade/soon", comingSoon: true },
      { name: "Live", path: "/arcade/live", comingSoon: false },
      { name: "Default", path: "/arcade/default", comingSoon: false },
    ]);
    expect(entries).toEqual(original);
  });

  it("derives every registered game without exposing coming-soon links as live", () => {
    expect(gameRows(games)).toEqual(
      games.map(({ name, path, comingSoon }) => ({
        name,
        path,
        comingSoon: comingSoon ?? false,
      })),
    );
    expect(gameRows(games).filter((game) => !game.comingSoon).map((game) => game.path))
      .toEqual([
        "/arcade/snake", "/arcade/dino", "/arcade/pacman", "/arcade/memory", "/arcade/sudoku",
        "/arcade/word-search",
      ]);
  });
});
