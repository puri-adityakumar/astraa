import { describe, expect, it } from "vitest";

import { FOOTER_ROUTES, footerVariant } from "./footer";

describe("footerVariant", () => {
  it("lists only the home and directory/info routes for the full footer", () => {
    expect([...FOOTER_ROUTES]).toEqual([
      "/",
      "/explore",
      "/tools",
      "/arcade",
      "/changelog",
      "/privacy",
    ]);
  });

  it.each(["/", "/explore", "/tools", "/arcade", "/changelog", "/privacy"])(
    "returns full on %s",
    (path) => {
      expect(footerVariant(path)).toBe("full");
    },
  );

  it.each(["/explore/", "/tools/", "/arcade//", "/changelog/", "/privacy/", "//"])(
    "normalizes the trailing slash in %s",
    (path) => {
      expect(footerVariant(path)).toBe("full");
    },
  );

  it.each(["/tools/password", "/tools/json", "/tools/hash/", "/tools/currency"])(
    "returns compact on the tool route %s",
    (path) => {
      expect(footerVariant(path)).toBe("compact");
    },
  );

  it.each(["/arcade/snake", "/arcade/pacman", "/arcade/word-search", "/arcade/snake/"])(
    "returns compact on the game route %s",
    (path) => {
      expect(footerVariant(path)).toBe("compact");
    },
  );

  it.each([null, undefined, ""])("returns null when the pathname is %s", (path) => {
    expect(footerVariant(path)).toBeNull();
  });

  it.each([
    "/does-not-exist",
    "/contribute",
    "/terminal",
    "/explorer",
    "/Tools",
    "/tools?x=1",
    "/tools/password/extra",
    "/arcade/snake/extra",
  ])("returns null on the unmatched route %s", (path) => {
    expect(footerVariant(path)).toBeNull();
  });
});
