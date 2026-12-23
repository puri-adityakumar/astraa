import { describe, expect, it } from "vitest";
import type { TermTheme } from "./cookies";
import { schemeCss, TERM_CSS_VARS } from "./theme-css";
import { getScheme, SCHEME_IDS, shadcnTokens } from "./themes";

function blockFor(css: string, id: TermTheme): string {
  const block = new RegExp(`\\[data-term-theme="${id}"\\]\\{([^}]*)\\}`).exec(css)?.[1];
  if (!block) throw new Error(`No CSS block for ${id}`);
  return block;
}

describe("schemeCss", () => {
  const css = schemeCss();
  const base = css.slice(0, css.indexOf("@media"));
  const lightMedia = css.slice(css.indexOf("@media"));

  it("declares every terminal colour variable from the scheme colours", () => {
    for (const id of SCHEME_IDS) {
      const block = blockFor(css, id);
      for (const key of Object.keys(TERM_CSS_VARS) as Array<
        keyof typeof TERM_CSS_VARS
      >) {
        expect(block, `${id} ${TERM_CSS_VARS[key]}`).toContain(
          `${TERM_CSS_VARS[key]}: ${getScheme(id).colors[key]}`,
        );
      }
    }
  });

  it("maps the shadcn HSL tokens for every explicit scheme", () => {
    const checked = [
      "background", "foreground", "card", "muted-foreground", "primary", "ring",
    ] as const;
    for (const id of SCHEME_IDS) {
      const block = blockFor(css, id);
      const tokens = shadcnTokens(id);
      for (const token of checked) {
        expect(block, `${id} --${token}`).toContain(`--${token}: ${tokens[token]}`);
      }
    }
  });

  it("resolves auto to mocha by default and latte under the light media query", () => {
    const autoBase = blockFor(base, "auto");
    expect(autoBase).toContain(`--term-bg: ${getScheme("mocha").colors.bg}`);
    expect(autoBase).toContain(`--term-fg: ${getScheme("mocha").colors.fg}`);
    expect(autoBase).not.toContain(getScheme("latte").colors.bg);

    expect(css).toContain("@media (prefers-color-scheme: light)");
    const media = blockFor(lightMedia, "auto");
    expect(media).toContain(`--term-bg: ${getScheme("latte").colors.bg}`);
    expect(media).toContain(`--term-fg: ${getScheme("latte").colors.fg}`);
    expect(media).not.toContain(getScheme("mocha").colors.bg);
  });

  it("keeps explicit scheme blocks outside media queries for instant switching", () => {
    for (const id of SCHEME_IDS) {
      expect(base, id).toContain(`[data-term-theme="${id}"]`);
    }
  });

  it("emits each variable once per explicit scheme plus twice for auto", () => {
    for (const variable of Object.values(TERM_CSS_VARS)) {
      // Colon-terminated so "--term-surface" does not count "--term-surface2".
      const occurrences = css.split(`${variable}:`).length - 1;
      expect(occurrences, variable).toBe(2 * (SCHEME_IDS.length + 2));
    }
  });

  it("also scopes every scheme at :root via :has for portalled overlays", () => {
    for (const id of SCHEME_IDS) {
      expect(css).toContain(
        `:root:has([data-flavour="terminal"][data-term-theme="${id}"])`,
      );
    }
    expect(lightMedia).toContain(
      ':root:has([data-flavour="terminal"][data-term-theme="auto"])',
    );
  });

  it("keeps the :root:has blocks outside media queries for explicit schemes", () => {
    for (const id of SCHEME_IDS) {
      expect(base, id).toContain(
        `:root:has([data-flavour="terminal"][data-term-theme="${id}"])`,
      );
    }
  });
});
