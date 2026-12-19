import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { tools } from "@/lib/tools";
import { games } from "@/lib/games";
import { HeroSection } from "@/components/home/hero-section";
import { ContentGrid } from "@/components/content-grid";
import { LandingNavigation } from "@/components/home/landing-navigation";
import { SearchButton } from "@/components/command-menu";
import { ExploreClient } from "@/components/explore/explore-client";
import { ToolsClient } from "@/components/tools/tools-client";

describe("Web discovery", () => {
  it.each([ExploreClient, ToolsClient])(
    "gives the %s route scroll target clearance for the floating bar",
    (Directory) => {
      const html = renderToStaticMarkup(createElement(Directory));
      const root = html.match(/^<div [^>]*>/)?.[0];
      expect(root).toContain("scroll-mt-24");
      expect(root).not.toContain("tabindex");
    },
  );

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

  it("keeps the landing header to search, terminal, theme and the GitHub repo", () => {
    const header = renderToStaticMarkup(createElement(LandingNavigation, { onSearch: () => {} }));
    expect(header).not.toContain('href="/contribute"');
    expect(header).not.toContain('href="/tools"');
    expect(header).toMatch(
      /<a [^>]*href="https:\/\/github.com\/puri-adityakumar\/astraa"[^>]*target="_blank"/,
    );
    expect(header).toContain('aria-label="astraa on GitHub"');
    expect(header).toContain('<span class="sr-only">Switch to Terminal</span>');
    expect(header).not.toContain("<span>Switch to Terminal</span>");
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
