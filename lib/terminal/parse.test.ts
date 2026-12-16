import { describe, expect, it } from "vitest";
import { parseInput, rejectsSqlInsertion } from "@/lib/terminal/parse";

describe("parseInput", () => {
  it("treats the empty string as empty", () => {
    expect(parseInput("")).toEqual({ kind: "empty" });
  });

  it("treats whitespace-only input as empty", () => {
    expect(parseInput("   ")).toEqual({ kind: "empty" });
    expect(parseInput("\t\n  ")).toEqual({ kind: "empty" });
  });

  it("classifies input without a leading slash as text, trimmed", () => {
    expect(parseInput("hello")).toEqual({ kind: "text", text: "hello" });
    expect(parseInput("  hello world  ")).toEqual({ kind: "text", text: "hello world" });
  });

  it("parses a bare command with no args", () => {
    expect(parseInput("/help")).toEqual({
      kind: "command",
      name: "help",
      args: "",
      raw: "/help",
    });
  });

  it("trims whitespace around the input", () => {
    expect(parseInput("   /clear   ")).toEqual({
      kind: "command",
      name: "clear",
      args: "",
      raw: "/clear",
    });
  });

  it("keeps the command name as typed (case resolved at resolve time)", () => {
    expect(parseInput("/HELP")).toEqual({
      kind: "command",
      name: "HELP",
      args: "",
      raw: "/HELP",
    });
  });

  it("preserves args case and inner spacing, trimming the edges", () => {
    expect(parseInput("/hash   hello  world  ")).toEqual({
      kind: "command",
      name: "hash",
      args: "hello  world",
      raw: "/hash   hello  world",
    });
  });

  it.each(["regex", "Re"])("preserves the /%s subject suffix, not command separators", (name) => {
    const raw = `/${name}\t  /X $/g  X \t\u00a0`;
    expect(parseInput(`  ${raw}`)).toEqual({
      kind: "command",
      name,
      args: "/X $/g  X \t\u00a0",
      raw,
    });
  });

  it.each(["regex", "re"])("keeps whitespace-only arguments bare for /%s", (name) => {
    expect(parseInput(`/${name} \t `)).toEqual({
      kind: "command",
      name,
      args: "",
      raw: `/${name}`,
    });
  });

  it("splits on the first whitespace of any kind", () => {
    expect(parseInput("/hash\tabc def")).toEqual({
      kind: "command",
      name: "hash",
      args: "abc def",
      raw: "/hash\tabc def",
    });
  });

  it("keeps mixed-case args untouched", () => {
    expect(parseInput("/theme Dracula")).toEqual({
      kind: "command",
      name: "theme",
      args: "Dracula",
      raw: "/theme Dracula",
    });
  });

  it("preserves SQL spacing through end of input", () => {
    const raw = `/SQL format select 'a  b' as "field  name" -- keep  \t`;
    expect(parseInput(`  ${raw}`)).toEqual({
      kind: "command",
      name: "SQL",
      args: raw.slice(5),
      raw,
    });
  });

  it("parses a bare slash as an empty command name", () => {
    expect(parseInput("/")).toEqual({
      kind: "command",
      name: "",
      args: "",
      raw: "/",
    });
  });

  it("parses a slash followed by whitespace as an empty command name", () => {
    expect(parseInput("/   help")).toEqual({
      kind: "command",
      name: "",
      args: "help",
      raw: "/   help",
    });
  });
});

describe("rejectsSqlInsertion", () => {
  it("checks the prospective command, including a partial or selected draft", () => {
    expect(rejectsSqlInsertion("/s", 2, 2, "ql format select 1\nfrom samples")).toBe(true);
    expect(rejectsSqlInsertion("/sx draft", 2, 3, "ql\r\n")).toBe(true);
    expect(rejectsSqlInsertion("", 0, 0, "/sq\nl check select 1")).toBe(true);
    expect(rejectsSqlInsertion("/sql ", 5, 5, "format select 1\rfrom samples")).toBe(true);
  });

  it("treats multiline drop on SQL as unsafe even if the drop caret is not the selection", () => {
    expect(rejectsSqlInsertion("/sql format select 1", 0, 0, "custom\ntext", true)).toBe(true);
    expect(rejectsSqlInsertion("/sq", 0, 0, "l format select 1\nfrom samples", true)).toBe(true);
    expect(rejectsSqlInsertion("/sqformat select 1", 0, 0, "l \n", true)).toBe(true);
  });

  it("does not block single-line SQL or unrelated command insertion", () => {
    expect(rejectsSqlInsertion("/sql ", 5, 5, "format select 'a  b'  ")).toBe(false);
    expect(rejectsSqlInsertion("/regex ", 7, 7, "/sql\ntext")).toBe(false);
    expect(rejectsSqlInsertion("/sqlmore ", 9, 9, "new\ntext", true)).toBe(false);
  });
});
