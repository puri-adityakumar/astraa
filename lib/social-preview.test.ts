import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { homeMetadata, toolMetadataBySlug } from "@/lib/site-metadata";
import { socialImage } from "@/lib/social-preview";

describe("social preview", () => {
  it("points to a public PNG with the advertised dimensions", () => {
    const url = new URL(socialImage.url);
    expect(url.origin).toBe("https://astraadottech.vercel.app");
    const png = readFileSync(join("public", url.pathname));
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(png.readUInt32BE(16)).toBe(socialImage.width);
    expect(png.readUInt32BE(20)).toBe(socialImage.height);
    expect(socialImage.alt).toContain("Astraa");
  });

  it.each(Object.entries({ home: homeMetadata, ...toolMetadataBySlug }))(
    "uses the same large card on both flavours of %s",
    (_, metadata) => {
      expect(metadata.openGraph?.images).toEqual([socialImage]);
      expect(metadata.twitter).toMatchObject({
        card: "summary_large_image",
        images: [socialImage],
      });
    },
  );
});
