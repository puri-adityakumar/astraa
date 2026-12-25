import { describe, expect, it } from "vitest";
import { diagnostic, imageName, imageSnippet, readImage } from "./document";

describe("local diagnostics", () => {
  it("links the first TeX error without exposing the rest of the log", () => {
    expect(diagnostic("! Missing $ inserted.\nl.2 private\n! More\nl.3", "one\ntwo\nthree"))
      .toEqual({ line: 2, message: "Missing $ inserted." });
    expect(diagnostic("! Internal error\nl.999 bad", "one").line).toBeUndefined();
    expect(diagnostic("No pages of output.", "").message).toContain("No PDF");
    const ended = "! File ended while scanning use of \\frac .\nl.3 \\input{document.tex}";
    expect(diagnostic(ended, "one\ntwo\nthree").line).toBeUndefined();
  });

  it("locates missing packages at their declaration, not the next TeX prompt", () => {
    const result = diagnostic("! LaTeX Error: File `bad.sty' not found.\nl.3 \\begin",
      "% bad\n\\usepackage{bad}\n\\begin{document}");
    expect(result.line).toBe(2);
    expect(result.message).toContain("local bundle");
  });
});

describe("local figures", () => {
  it("keeps a safe filename and does not replace existing assets", () => {
    expect(imageName("plot.png", [{ name: "plot.png", data: "" }])).toBe("plot-2.png");
    expect(imageName("../a \\}%.jpg", [])).toBe("---a----.jpg");
  });

  it("adds graphicx once and keeps the image inside the document", () => {
    const source = "\\begin{document}body\\end{document}";
    const edits = imageSnippet(source, "test.png", 0)!;
    expect(edits[0]).toEqual({ from: 0, insert: "\\usepackage{graphicx}\n" });
    expect(edits[1]?.from).toBe(source.indexOf("\\end"));
    const ready = "\\usepackage{amsmath, graphicx}\n" + source;
    expect(imageSnippet(ready, "test.png", ready.indexOf("body"))).toHaveLength(1);
    expect(imageSnippet("", "test.png", 0)).toBeNull();
  });

  it("rejects disguised, unsupported and oversized images before decoding", async () => {
    await expect(readImage(new File(["bad"], "bad.png"), [])).rejects.toThrow("Invalid");
    await expect(readImage(new File(["bad"], "bad.svg"), [])).rejects.toThrow("PNG or JPEG");
    await expect(readImage(new File([new Uint8Array(5242881)], "big.jpg"), []))
      .rejects.toThrow("5 MB");
  });
});
