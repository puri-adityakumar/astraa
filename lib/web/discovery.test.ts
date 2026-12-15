import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { tools } from "@/lib/tools";
import { games } from "@/lib/games";
import { HeroSection } from "@/components/home/hero-section";
import { ContentGrid } from "@/components/content-grid";
import { SearchButton } from "@/components/command-menu";

describe("Web discovery", () => {
  it("renders Explore as one interactive link without a nested button", () => {
    const home = renderToStaticMarkup(createElement(HeroSection));
    const links = home.match(/<a [^>]*href="\/explore"[^>]*>.*?<\/a>/g);
    expect(links).toHaveLength(1);
    expect(links?.[0]).toContain("Explore");
    expect(links?.[0]).not.toContain("<button");
  });

  it.each([true, false])("labels the search trigger (floating: %s)", (floating) => {
    const button = renderToStaticMarkup(
      createElement(SearchButton, { floating, onSearch: () => {} }),
    );
    expect(button).toContain('aria-label="Search tools and games"');
    expect(button).toContain('aria-haspopup="dialog"');
    expect(button).toContain('aria-keyshortcuts="Control+k Meta+k Control+/ Meta+/"');
  });

  it("shows the full live directory without turning gated items into clickable links", () => {
    const items = [...tools, ...games];
    const grid = renderToStaticMarkup(createElement(ContentGrid, { items }));
    expect(grid.match(/<h3\b/g)).toHaveLength(items.length);
    expect(grid.match(/<a\b/g)).toHaveLength(items.filter((item) => !item.comingSoon).length);
    for (const item of items) {
      expect(grid.includes(`href="${item.path}"`)).toBe(!item.comingSoon);
    }
    expect(grid).not.toContain('href="#"');
  });

  it("provides artwork for each displayed Foldout tool icon", () => {
    const asset = new URL("../../public/assets/foldout/tools.svg", import.meta.url);
    const svg = readFileSync(asset, "utf8");
    const grid = renderToStaticMarkup(createElement(ContentGrid, { items: tools }));
    const uses = [...grid.matchAll(/<use href="\/assets\/foldout\/tools.svg#([^"]+)"/g)];
    expect(uses).toHaveLength(tools.length);
    for (const [, id] of uses) expect(svg).toContain(`<symbol id="${id}"`);
  });
});
