import { readFileSync } from "node:fs";
import { unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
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
import { Footer } from "@/components/footer";
import ContributePage from "@/app/(site)/contribute/page";
import { terminalRewritePath } from "@/lib/terminal/flavour";
import nextConfig from "../../next.config.js";

describe("Web discovery", () => {
  it("serves the contribution content without bouncing through the Terminal home", async () => {
    const response = await unstable_getResponseFromNextConfig({
      nextConfig,
      url: "https://www.astraa.tech/contribute",
    });
    expect(response.headers.get("location")).toBeNull();
    expect(terminalRewritePath("/contribute")).toBeNull();
    const html = renderToStaticMarkup(createElement(ContributePage));
    expect(html).toContain('id="contribute"');
    expect(html).toContain("Getting Started");
  });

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

  it("keeps the footer to X, GitHub and internal changelog and privacy links", () => {
    const footer = renderToStaticMarkup(createElement(Footer));
    for (const [href, label] of [
      ["https://x.com/adityawaslost", "Aditya on X"],
      ["https://github.com/puri-adityakumar/astraa", "astraa on GitHub"],
    ]) {
      const link = footer.match(new RegExp(`<a [^>]*href="${href}"[^>]*>`))?.[0];
      expect(link).toContain(`aria-label="${label}"`);
      expect(link).toContain('target="_blank"');
      expect(link).toContain('rel="noopener noreferrer"');
    }
    expect(footer).not.toContain("t.me");
    expect(footer).not.toContain("mailto:");
    expect(footer).toMatch(/<a [^>]*href="\/changelog"[^>]*>changelog<\/a>/);
    expect(footer).toMatch(/<a [^>]*href="\/privacy"[^>]*>privacy<\/a>/);
    expect(footer).not.toContain("roadmap");
    expect(footer).not.toContain("notion.site");
    expect(footer).not.toMatch(/>\s*Docs\s*</);
    expect(footer).not.toContain("Contributed by");
    expect(footer).not.toContain("<img");
  });

  it("renders the compact one-line footer without the logo or social row", () => {
    const footer = renderToStaticMarkup(createElement(Footer, { variant: "compact" }));
    expect(footer).not.toContain('aria-label="Astraa home"');
    expect(footer).not.toContain('aria-label="astraa on GitHub"');
    expect(footer).not.toContain("t.me");
    expect(footer).not.toContain("mailto:");
    expect(footer).toContain("Astraa");
    expect(footer).toMatch(/<a [^>]*href="\/changelog"[^>]*>changelog<\/a>/);
    expect(footer).toMatch(/<a [^>]*href="\/privacy"[^>]*>privacy<\/a>/);
    expect(footer).not.toContain("roadmap");
    expect(footer).not.toContain("notion.site");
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

  it.each([["tools", tools], ["games", games]] as const)(
    "provides Foldout artwork for each displayed %s icon",
    (sprite, items) => {
      const asset = new URL(`../../public/assets/foldout/${sprite}.svg`, import.meta.url);
      const svg = readFileSync(asset, "utf8");
      const grid = renderToStaticMarkup(createElement(ContentGrid, { items: [...items] }));
      const pattern = new RegExp(`<use href="/assets/foldout/${sprite}\\.svg#([^"]+)"`, "g");
      const uses = [...grid.matchAll(pattern)];
      expect(uses).toHaveLength(items.length);
      for (const [, id] of uses) expect(svg).toContain(`<symbol id="${id}"`);
    },
  );
});
