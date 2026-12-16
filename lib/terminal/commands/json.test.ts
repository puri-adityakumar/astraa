import { describe, expect, it } from "vitest";
import { findFirstSyntaxError, jsonCommand } from "./json";
import type { CommandContext, CommandResult } from "../types";

const ctx: CommandContext = { theme: "auto", commands: [jsonCommand] };

function answerParts(result: CommandResult): { text: string; code: string } {
  if (result.type !== "answer") {
    throw new Error(`Expected an answer, got ${result.type}`);
  }
  const text = result.output.find((b) => b.type === "text");
  const code = result.output.find((b) => b.type === "code");
  if (!text || text.type !== "text" || !code || code.type !== "code") {
    throw new Error("Expected a text block and a code block");
  }
  return { text: text.text, code: code.code };
}

describe("json command", () => {
  it.each(["", "   "])("shows inline syntax for %j", async (input) => {
    expect(await jsonCommand.run(input, ctx)).toMatchObject({
      type: "answer",
      output: [
        { type: "text", text: expect.stringContaining('/json {"size":2.54}') },
        { type: "text", text: expect.stringContaining("/json --open") },
      ],
    });
  });

  it("opens the editor without a payload only on the standalone flag", async () => {
    expect(await jsonCommand.run(" --open  ", ctx)).toEqual({ type: "open", slug: "json" });
    expect(await jsonCommand.run('--open {"a":1}', ctx)).toMatchObject({
      type: "answer",
      output: [{ type: "error", text: expect.stringContaining("Invalid JSON") }],
    });
    expect(answerParts(await jsonCommand.run('"--open"', ctx)).code).toBe('"--open"');
  });

  it("pretty-prints an object with a 2-space indent", async () => {
    const { text, code } = answerParts(await jsonCommand.run('{"a":1}', ctx));
    expect(text).toBe("Valid JSON");
    expect(code).toBe('{\n  "a": 1\n}');
  });

  it("keeps key order and shows every key", async () => {
    const { code } = answerParts(
      await jsonCommand.run('{"b":1,"a":2}', ctx),
    );
    expect(code).toBe('{\n  "b": 1,\n  "a": 2\n}');
  });

  it("pretty-prints nested arrays across lines", async () => {
    const { code } = answerParts(
      await jsonCommand.run('{"list":[1,2,3],"ok":true}', ctx),
    );
    expect(code).toBe(
      '{\n  "list": [\n    1,\n    2,\n    3\n  ],\n  "ok": true\n}',
    );
  });

  it("accepts the bare number literal 42", async () => {
    const { text, code } = answerParts(await jsonCommand.run("42", ctx));
    expect(text).toBe("Valid JSON");
    expect(code).toBe("42");
  });

  it("accepts string, boolean and null literals", async () => {
    expect(answerParts(await jsonCommand.run('"x"', ctx)).code).toBe('"x"');
    expect(answerParts(await jsonCommand.run("true", ctx)).code).toBe("true");
    expect(answerParts(await jsonCommand.run("null", ctx)).code).toBe("null");
  });

  it("trims surrounding whitespace around the JSON", async () => {
    const { code } = answerParts(await jsonCommand.run("  [1]  ", ctx));
    expect(code).toBe("[\n  1\n]");
  });

  it("preserves numeric spelling in shorthand and explicit transformations", async () => {
    const input = "{\"z\":1e400,\"id\":9007199254740993,\"small\":1e-400,\"a\":[-0,1.2300]}";
    for (const verb of ["", "format ", "fmt ", "minify ", "min ", "sort "]) {
      const { code } = answerParts(await jsonCommand.run(`${verb}${input}`, ctx));
      expect(code.replace(/\s/g, "")).toBe(verb === "sort "
        ? "{\"a\":[-0,1.2300],\"id\":9007199254740993,\"small\":1e-400,\"z\":1e400}"
        : input);
    }
  });

  it.each(["validate", "check"])("validates null with %s", async (verb) => {
    expect(await jsonCommand.run(`${verb} null`, ctx)).toEqual({
      type: "answer", output: [{ type: "text", text: "Valid JSON" }],
    });
  });

  it("suggests a fix for an explicit action", async () => {
    expect(await jsonCommand.run("minify {", ctx)).toMatchObject({
      type: "answer", output: [{ type: "error", text: expect.stringContaining("/json minify") }],
    });
  });

  it("asks for a missing document after an explicit action", async () => {
    expect(await jsonCommand.run("sort", ctx)).toEqual({
      type: "answer",
      output: [{ type: "error", text: 'Add JSON. Try /json sort {"size":2.54}.' }],
    });
  });

  it.each([
    [JSON.stringify("a".repeat(5000)), "Input"],
    [JSON.stringify(Array.from({ length: 100 }, () => Array(10).fill(0))), "Output"],
  ])("reports oversize %s inline while leaving drafts alone", async (input, kind) => {
    expect(await jsonCommand.run(input, ctx)).toEqual({
      type: "answer",
      output: [{
        type: "error",
        text: `${kind} exceeds 4,096 characters. Draft unchanged. ` +
          "For larger documents, use /json --open.",
      }],
    });
  });

  it.each([
    ['{"a":}', 5],
    ["[1,", 3],
    ["{} x", 3],
  ])("shows the location of malformed input %j inline", async (input, position) => {
    expect(await jsonCommand.run(input, ctx)).toEqual({
      type: "answer",
      output: [{
        type: "error",
        text: `Invalid JSON at position ${position}. Try /json {"size":2.54}.`,
      }],
    });
  });

  it("is registered under the Developer Tools category", () => {
    expect(jsonCommand.name).toBe("json");
    expect(jsonCommand.aliases).toEqual([]);
    expect(jsonCommand.slug).toBe("json");
    expect(jsonCommand.status).toBe("live");
    expect(jsonCommand.category).toBe("Developer Tools");
  });
});

describe("findFirstSyntaxError", () => {
  it("returns null for valid JSON", () => {
    expect(findFirstSyntaxError('{"a": [1, 2.5, true, null, "s"]}')).toBeNull();
    expect(findFirstSyntaxError('  { "ké y": "\\u00e9" }  ')).toBeNull();
  });

  it("locates an unexpected token", () => {
    expect(findFirstSyntaxError('{"a":}')).toBe(5);
  });

  it("locates a missing value at end of input", () => {
    expect(findFirstSyntaxError("[1,")).toBe(3);
    expect(findFirstSyntaxError('{"a"')).toBe(4);
  });

  it("locates trailing garbage", () => {
    expect(findFirstSyntaxError("{} x")).toBe(3);
    expect(findFirstSyntaxError("42 nope")).toBe(3);
  });

  it("locates an unterminated string", () => {
    expect(findFirstSyntaxError('{"a": "b')).toBe(8);
  });

  it("locates a bad escape sequence", () => {
    expect(findFirstSyntaxError('"\\q"')).toBe(1);
    expect(findFirstSyntaxError('"\\u12"')).toBe(1);
  });

  it("locates a raw control character in a string", () => {
    expect(findFirstSyntaxError('"a\u0000b"')).toBe(2);
  });

  it("locates a property name that is not a string", () => {
    expect(findFirstSyntaxError("{a:1}")).toBe(1);
  });

  it("locates a malformed number", () => {
    expect(findFirstSyntaxError("[1.2.3]")).toBe(4);
    expect(findFirstSyntaxError("[-]")).toBe(1);
  });

  it("locates empty input", () => {
    expect(findFirstSyntaxError("")).toBe(0);
    expect(findFirstSyntaxError("   ")).toBe(3);
  });

  it("locates a trailing comma in objects and arrays", () => {
    expect(findFirstSyntaxError('{"a":1,}')).toBe(7);
    expect(findFirstSyntaxError("[1,2,]")).toBe(5);
  });
});
