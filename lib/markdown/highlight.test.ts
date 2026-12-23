import { beforeAll, describe, expect, it } from "vitest";
import { createHighlighter, type Highlighter } from "shiki";

import { getCachedMarkdownCode, highlightMarkdownCode } from "./highlight";

const THEMES = ["github-light", "github-dark"] as const;
const SAMPLE_BLOCKS = [
  ["markdown", "## Embedded\n\n~~~js\nconst answer = 42;\n~~~\n\n~~~bash\necho hi\n~~~\n"],
  ["javascript", "const value = '<em> & Café';\n"],
  ["typescript", "const value: number = 123;\n\n"],
  ["python", "def greet():\n    return 'नमस्ते'\n"],
  ["bash", "printf '%s\\n' 'Café' | sort\n"],
  ["json", '{ "emoji": "👩🏽‍💻", "enabled": true }\n'],
  ["text", "<code>literal & not HTML</code>\r\n"],
] as const;

describe("Markdown highlighting", () => {
  let reference: Highlighter;

  beforeAll(async () => {
    reference = await createHighlighter({
      langs: ["javascript", "typescript", "python", "bash", "json", "markdown"],
      themes: [...THEMES],
    });
  });

  it("matches full Shiki markup in both themes, including embedded Markdown grammars", async () => {
    for (const theme of THEMES) {
      for (const [lang, code] of SAMPLE_BLOCKS) {
        const expected = reference.codeToHtml(code, { lang, theme });
        expect(await highlightMarkdownCode(code, lang, theme)).toBe(expected);
        expect(getCachedMarkdownCode(code, lang, theme)).toBe(expected);
      }
    }
  });

  it("uses exact source, effective language and theme when reusing markup", async () => {
    const code = "const count = 1;\n";
    const light = await highlightMarkdownCode(code, "typescript", "github-light");
    expect(getCachedMarkdownCode(code, "typescript", "github-dark")).toBeUndefined();
    expect(getCachedMarkdownCode(code.replace("1", "2"), "typescript", "github-light"))
      .toBeUndefined();

    const fallback = await highlightMarkdownCode(code, "unsupported", "github-light");
    expect(fallback).not.toBe(light);
    expect(fallback).toBe(reference.codeToHtml(code, { lang: "text", theme: "github-light" }));
    expect(getCachedMarkdownCode(code, "js", "github-light")).toBe(fallback);
  });

  it("does not retain oversized markup or grow with an unbounded number of fences", async () => {
    const first = "old entry\n";
    const large = "x".repeat(33_000);
    await highlightMarkdownCode(first, "text", "github-light");
    await highlightMarkdownCode(large, "text", "github-light");
    expect(getCachedMarkdownCode(large, "text", "github-light")).toBeUndefined();
    for (let index = 0; index < 512; index++) {
      await highlightMarkdownCode(`distinct block ${index}\n`, "text", "github-light");
    }
    expect(getCachedMarkdownCode(first, "text", "github-light")).toBeUndefined();
    expect(getCachedMarkdownCode("distinct block 511\n", "text", "github-light")).toBeDefined();
  });
});
