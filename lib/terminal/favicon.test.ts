import { describe, expect, it } from "vitest";
import { terminalFavicon } from "./favicon";
import { AUTO, SCHEMES } from "./themes";

describe("Terminal favicon", () => {
  it.each(SCHEMES)("uses $id's background and accent regardless of OS preference", (scheme) => {
    const href = terminalFavicon(scheme.id, true);
    expect(terminalFavicon(scheme.id, false)).toBe(href);
    expect(href).toMatch(/^data:image\/svg\+xml,/);
    expect(href).not.toContain("#");
    const svg = decodeURIComponent(href);
    expect(svg).toContain(`fill="${scheme.colors.bg}"`);
    expect(svg).toContain(`fill="${scheme.colors.accent}"`);
  });

  it("follows the system palette in auto mode", () => {
    expect(terminalFavicon("auto", true)).toBe(terminalFavicon(AUTO.dark, true));
    expect(terminalFavicon("auto", false)).toBe(terminalFavicon(AUTO.light, false));
  });
});
