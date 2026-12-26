import { describe, expect, it } from "vitest";
import { homeMetadata, toolMetadataBySlug } from "@/lib/site-metadata";

const EXPECTED_SLUGS = [
  "base64",
  "calculator",
  "currency",
  "epoch",
  "hash",
  "image",
  "json",
  "markdown",
  "music",
  "password",
  "regex",
  "snippet-generator",
  "sql",
  "text",
  "units",
];

describe("site-metadata", () => {
  it("exposes exactly the expected tool slugs", () => {
    expect(Object.keys(toolMetadataBySlug).sort()).toEqual([...EXPECTED_SLUGS].sort());
  });

  it.each(EXPECTED_SLUGS)(
    "has title, description and canonical for /tools/%s",
    (slug) => {
      const metadata = toolMetadataBySlug[slug];
      expect(metadata).toBeDefined();
      expect(metadata?.title).toBeTruthy();
      expect(metadata?.description).toBeTruthy();
      expect(metadata?.alternates?.canonical).toBe(`/tools/${slug}`);
      expect(metadata?.openGraph?.url).toBe(`/tools/${slug}`);
    },
  );

  it.each(EXPECTED_SLUGS)(
    "leaves the brand suffix to the root title template for /tools/%s",
    (slug) => {
      const metadata = toolMetadataBySlug[slug];
      const titles = [
        metadata?.title,
        metadata?.openGraph?.title,
        metadata?.twitter?.title,
      ];
      for (const title of titles) {
        expect(JSON.stringify(title ?? "").toLowerCase()).not.toContain("| astraa");
      }
    },
  );

  it("keeps the home title and canonical", () => {
    expect(homeMetadata.title).toEqual({
      absolute: "Free Online Utility Tools for Developers & Creators",
    });
    expect(homeMetadata.alternates?.canonical).toBe("/");
    expect(homeMetadata.openGraph?.url).toBe("/");
  });
});
