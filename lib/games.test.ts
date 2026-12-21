import { existsSync } from "node:fs";
import { join } from "node:path";
import { unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
import { describe, expect, it } from "vitest";
import { Gamepad2 } from "lucide-react";
import nextConfig from "../next.config.js";
import { availableGames, gameRobots, games, indexableGames } from "./games";
import type { Game } from "./games";

const SITE_GAMES_DIR = join(process.cwd(), "app", "(site)", "arcade");

function routePageExists(gamePath: string): boolean {
  const slug = gamePath.replace(/^\/arcade\//, "");
  return existsSync(join(SITE_GAMES_DIR, slug, "page.tsx"));
}

describe("games registry", () => {
  it.each(["", "/snake", "/dino", "/pacman", "/memory", "/sudoku", "/word-search"])(
    "permanently redirects /games%s to Arcade with the query intact",
    async (suffix) => {
      const response = await unstable_getResponseFromNextConfig({
        url: `https://www.astraa.tech/games${suffix}?from=bookmark`,
        nextConfig,
      });
      expect(response.status).toBe(308);
      expect(response.headers.get("location"))
        .toBe(`https://www.astraa.tech/arcade${suffix}?from=bookmark`);
    },
  );

  it("keeps every path inside /arcade and unique", () => {
    const paths = games.map((game) => game.path);
    expect(paths.every((gamePath) => gamePath.startsWith("/arcade/"))).toBe(true);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("never lists a game as available without a shipped route page", () => {
    const phantom = games
      .filter((game) => !game.comingSoon)
      .filter((game) => !routePageExists(game.path))
      .map((game) => game.path);

    expect(phantom).toEqual([]);
  });

  it("does not register a 2048 route that the app does not serve", () => {
    expect(games.find((game) => game.path === "/arcade/2048")).toBeUndefined();
  });

  it("lists Wayfinder as playable with its compatibility slug", () => {
    expect(availableGames().find((game) => game.path === "/arcade/pacman"))
      .toMatchObject({ name: "Wayfinder", noindex: true });
  });
});

describe("availableGames", () => {
  const registry: Game[] = [
    { name: "Live", description: "shipped", path: "/arcade/live", icon: Gamepad2 },
    {
      name: "Soon",
      description: "under construction",
      path: "/arcade/soon",
      icon: Gamepad2,
      comingSoon: true,
    },
    {
      name: "Also Live",
      description: "shipped",
      path: "/arcade/also-live",
      icon: Gamepad2,
      comingSoon: false,
    },
  ];

  it("returns only non-coming-soon games in registry order", () => {
    expect(availableGames(registry).map((game) => game.name)).toEqual([
      "Live",
      "Also Live",
    ]);
  });

  it("defaults to the site registry and preserves the source objects", () => {
    expect(availableGames()).toEqual(games.filter((game) => !game.comingSoon));
  });

  it("keeps a private playable game visible in the catalog but absent from the sitemap", () => {
    const privateGame = {
      name: "Private", description: "playable", path: "/arcade/private", icon: Gamepad2,
      noindex: true,
    };
    const list = [...registry, privateGame];
    expect(availableGames(list)).toContain(privateGame);
    expect(indexableGames(list).map((game) => game.path))
      .toEqual(["/arcade/live", "/arcade/also-live"]);
    expect(indexableGames()).toEqual([]);
    for (const path of [
      "/arcade/snake", "/arcade/memory", "/arcade/dino", "/arcade/sudoku", "/arcade/word-search",
      "/arcade/pacman",
    ]) {
      expect(gameRobots(path)).toEqual({ index: false, follow: true });
    }
  });
});
