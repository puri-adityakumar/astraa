import { describe, expect, it } from "vitest";
import { currentHighlight } from "./editor-source";
import { highlight } from "./highlight";

describe("snippet editor highlight snapshots", () => {
  const source = { code: "const demo = 1;", language: "typescript", theme: "github-dark" };
  const result = { lines: [[{ content: source.code }]], bg: "#000", fg: "#fff" };
  const snapshot = { ...source, result };

  it("only paints tokens from the current source, language and theme", () => {
    expect(currentHighlight(source, snapshot)).toBe(result);
    expect(currentHighlight(source, null)).toBeNull();
    expect(currentHighlight({ ...source, code: `${source.code}\n` }, snapshot)).toBeNull();
    expect(currentHighlight({ ...source, language: "javascript" }, snapshot)).toBeNull();
    expect(currentHighlight({ ...source, theme: "github-light" }, snapshot)).toBeNull();
  });

  it("keeps tabs, empty lines, and the long-line suffix at their original offsets", async () => {
    const code = `\tconst audit = "${"A".repeat(800)}END";  \n\n\t// fixture\n`;
    const highlighted = await highlight(code, source.language, source.theme);
    expect(highlighted.lines.map((line) => line.map((token) => token.content).join(""))
      .join("\n")).toBe(code);
  });
});
