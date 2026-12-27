import { describe, expect, it } from "vitest";
import { useJsonEditor } from "@/lib/stores/json-editor";
import {
  MAX_COMPARE_BYTES,
  MAX_COMPARE_DEPTH,
  MAX_COMPARE_PATH,
  MAX_COMPARE_ROWS,
  compareJson,
  displayPointer,
  parseCompareInput,
} from "./compare";

function compare(before: string, after: string) {
  const left = parseCompareInput(before);
  const right = parseCompareInput(after);
  if ("error" in left || "error" in right) throw new Error("Expected two valid inputs");
  return compareJson(left.value, right.value);
}

describe("JSON comparison", () => {
  it("lists the changed, added and removed paths with exact values", () => {
    const result = compare('{"plan":"starter","trial":true}', '{"plan":"pro","seats":5}');
    expect(result.counts).toEqual({ changed: 1, added: 1, removed: 1 });
    expect(result.rows).toEqual([
      { path: "/plan", before: '"starter"', after: '"pro"', status: "changed" },
      { path: "/seats", before: undefined, after: "5", status: "added" },
      { path: "/trial", before: "true", after: undefined, status: "removed" },
    ]);
  });

  it("ignores object key order and formatting at every depth, but not string spaces", () => {
    expect(compare('{"a":1,"b":2}', '{ "b": 2,\n"a": 1 }').rows).toEqual([]);
    const result = compare(
      '{"a":[{"n":null,"ok":true}],"b":"a b"}',
      '{"b":"ab","a":[{"ok":true,"n":null}]}',
    );
    expect(result.rows).toEqual([
      { path: "/b", before: '"a b"', after: '"ab"', status: "changed" },
    ]);
  });

  it("compares arrays by index, distinguishing missing, null and empty containers", () => {
    const result = compare('[1,"1",{},[null]]', '["1",1,[],[],null]');
    expect(result.rows).toEqual([
      { path: "/0", before: "1", after: '"1"', status: "changed" },
      { path: "/1", before: '"1"', after: "1", status: "changed" },
      { path: "/2", before: "{}", after: "[]", status: "changed" },
      { path: "/3/0", before: "null", after: undefined, status: "removed" },
      { path: "/4", before: undefined, after: "null", status: "added" },
    ]);
  });

  it("uses JSON Pointer escaping and only compares own properties", () => {
    const result = compare(
      '{"":0,"x/y":{"~1":false},"__proto__":null,"toString":1}',
      '{"":1,"x/y":{"~1":true},"constructor":2}',
    );
    expect(result.rows.map((row) => row.path)).toEqual([
      "/", "/__proto__", "/constructor", "/toString", "/x~1y/~01",
    ]);
    expect(result.counts).toEqual({ changed: 2, added: 1, removed: 2 });
  });

  it("keeps the root, empty key, whitespace and control characters distinguishable", () => {
    expect(displayPointer("")).toBe("(root)");
    expect(displayPointer("/")).toBe("/");
    expect(displayPointer("/ ")).toBe('"/ "');
    expect(displayPointer("/\n")).toBe('"/\\n"');
    expect(displayPointer("/\\n")).toBe('"/\\\\n"');
    expect(displayPointer("/\u202e")).toBe('"/\\u202e"');
  });

  it.each([
    ["null", "false"],
    ['"1"', "1"],
    ["9007199254740992", "9007199254740993"],
    ["9007199254740995", "9007199254740996"],
    ["1.000000000000000001", "1"],
    ["1e400", "1e401"],
    ["-1e-400", "0"],
    ["1e9007199254740993", "1e9007199254740992"],
  ])("distinguishes root values %s and %s without rounding", (before, after) => {
    expect(compare(before, after).rows).toEqual([
      { path: "", before, after, status: "changed" },
    ]);
  });

  it("compares equivalent decimals exactly and preserves tokens in added subtrees", () => {
    const result = compare(
      '{"x":[0,1.20,1e400,9007199254740993]}',
      '{"x":[-0,12e-1,10E+399,90071992547409930e-1],"n":[9007199254740993,-0]}',
    );
    expect(result.rows).toEqual([
      { path: "/n", before: undefined, after: "[9007199254740993,-0]", status: "added" },
    ]);
  });

  it("counts every change but limits displayed rows and flags shortened previews", () => {
    const count = MAX_COMPARE_ROWS + 7;
    const result = compare("[]", JSON.stringify(Array(count).fill("x".repeat(500))));
    expect(result.counts).toEqual({ added: count, changed: 0, removed: 0 });
    expect(result.rows).toHaveLength(MAX_COMPARE_ROWS);
    expect(result.shortened).toBe(true);
    expect(result.rows[0]?.after).toContain("…");
  });

  it("does not collapse two long paths into the same truncated label", () => {
    const key = "x".repeat(MAX_COMPARE_PATH);
    const result = compare("{}", JSON.stringify({ [key]: 1, [key + "b"]: 2, z: 3 }));
    expect(result.longPaths).toBe(true);
    expect(result.counts.added).toBe(3);
    expect(result.rows.map(({ path }) => path)).toEqual(["/z"]);
  });
});

describe("comparison input", () => {
  it("ignores late file reads and keeps the original draft when leaving Compare", () => {
    const { setText, setView } = useJsonEditor.getState();
    expect(setText('{"current":9007199254740993}')).toBe(true);
    setView("compare");
    expect(setText("null", "file")).toBe(false);
    expect(setText("{}")).toBe(false);
    setView("text");
    const draft = useJsonEditor.persist.getOptions().partialize?.(useJsonEditor.getState());
    expect(draft).toMatchObject({ text: '{"current":9007199254740993}', view: "text" });
  });

  it("never returns parser excerpts for invalid or empty documents", () => {
    expect(parseCompareInput("secret")).toEqual({ error: "Invalid JSON. Check the syntax." });
    expect(parseCompareInput("  ")).toHaveProperty("error");
    expect(parseCompareInput("null")).toEqual({ value: null });
  });

  it("enforces the UTF-8 byte limit, not just the character count", () => {
    const input = `"${"é".repeat(MAX_COMPARE_BYTES / 2 - 1)}"`;
    expect(parseCompareInput(input)).toHaveProperty("value");
    expect(parseCompareInput(input + " ")).toHaveProperty("error");
  });

  it("rejects excessive nesting even in a wholly added subtree, ignoring escaped strings", () => {
    const deep = "[".repeat(MAX_COMPARE_DEPTH) + '"\\"[{\\\\"' + "]".repeat(MAX_COMPARE_DEPTH);
    expect(parseCompareInput(deep)).toHaveProperty("value");
    expect(parseCompareInput(`{"added":${deep}}`)).toHaveProperty("error");
  });
});
