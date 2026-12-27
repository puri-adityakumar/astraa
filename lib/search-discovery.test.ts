import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import sitemap from "@/app/sitemap";
import { SITE_URL } from "@/lib/page-metadata";
import { homeMetadata, toolMetadataBySlug, toolsMetadata } from "@/lib/site-metadata";
import { tools } from "@/lib/tools";
import { relatedTool } from "@/lib/web/footer";
import { GITHUB_REPO_URL } from "@/lib/web/github";
import { Footer } from "@/components/footer";
import { PageStructuredData } from "@/components/page-structured-data";
import type { Metadata } from "next";

function structuredData(metadata: Metadata): unknown {
  const html = renderToStaticMarkup(createElement(PageStructuredData, { metadata }));
  const script = html.match(/^<script type="application\/ld\+json">(.*)<\/script>$/);
  if (!script?.[1]) throw new Error("Missing structured data");
  expect(script[1]).not.toContain("<");
  return JSON.parse(script[1]);
}

describe("Search discovery", () => {
  it("identifies the site and publisher without advertising catalog search", () => {
    const home = structuredData(homeMetadata);
    expect(home).toMatchObject({
      "@type": "WebSite",
      name: "Astraa",
      url: `${SITE_URL}/`,
      publisher: { "@type": "Organization", name: "Astraa", sameAs: [GITHUB_REPO_URL] },
    });
    expect(home).not.toHaveProperty("potentialAction");
    expect(structuredData(toolsMetadata)).toMatchObject({
      "@type": "CollectionPage",
      url: `${SITE_URL}/tools`,
    });
  });

  it.each(Object.entries(toolMetadataBySlug))("describes the app on /tools/%s", (slug, meta) => {
    const app = structuredData(meta);
    expect(app).toMatchObject({
      "@type": "WebApplication",
      name: meta.title,
      url: `${SITE_URL}/tools/${slug}`,
      description: meta.description,
    });
    expect(app).not.toHaveProperty("dateModified");
    expect(app).not.toHaveProperty("datePublished");
  });

  it("escapes script endings without changing the description", () => {
    const description = "A </script><script> tag";
    expect(structuredData({ ...homeMetadata, description })).toMatchObject({ description });
  });

  it("keeps the sitemap undated and limited to public indexable routes", () => {
    const paths = ["/tools", "/explore", "/privacy", "/changelog", ""];
    for (const tool of tools) {
      if (!tool.comingSoon && !["/tools/music", "/tools/sql"].includes(tool.path)) {
        paths.push(tool.path);
      }
    }
    const entries = sitemap();
    expect(entries.map((entry) => entry.url).sort())
      .toEqual(paths.map((path) => `${SITE_URL}${path}`).sort());
    expect(entries.some((entry) => entry.lastModified !== undefined)).toBe(false);
  });

  it("links to the directory from the homepage and a related tool from the compact footer", () => {
    const home = renderToStaticMarkup(createElement(Footer));
    expect(home).toMatch(/href="\/tools"[^>]*>all tools<\/a>/);
    const compact = renderToStaticMarkup(createElement(Footer, {
      variant: "compact",
      pathname: "/tools/snippet-generator",
    }));
    expect(compact).toMatch(/href="\/tools\/image"[^>]*>Related: Image Resizer<\/a>/);
    expect(relatedTool("/tools/snippet-generator/")?.path).toBe("/tools/image");
    expect(relatedTool("/tools/missing")).toBeUndefined();
    expect(relatedTool("/privacy")).toBeUndefined();
  });
});
