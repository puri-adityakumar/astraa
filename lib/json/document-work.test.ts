import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useJsonEditor } from "@/lib/stores/json-editor";
import { parseJson } from "./numbers";

beforeEach(() => {
  useJsonEditor.getState().reset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("JSON document work", () => {
  it("formats a matching worker result without reparsing or rounding; reparses a new edit", () => {
    const { setText, setParseResult, format, minify } = useJsonEditor.getState();
    const text = "{\"id\":9007199254740993,\"price\":1.2300,\"zero\":-0}";
    setText(text);
    setParseResult(structuredClone(parseJson(text)), []);
    const draft = useJsonEditor.persist.getOptions().partialize?.(useJsonEditor.getState());
    expect(draft).toMatchObject({ text, parsedValue: null, parsedAt: 0, diagnostics: [] });
    expect(draft).not.toHaveProperty("parsedText");
    const nativeParse = vi.spyOn(JSON, "parse");
    expect(format()).toBe(true);
    expect(useJsonEditor.getState().text).toBe(
      "{\n  \"id\": 9007199254740993,\n  \"price\": 1.2300,\n  \"zero\": -0\n}",
    );
    expect(nativeParse).not.toHaveBeenCalled();

    setText("  {\"new\":2}  ");
    expect(minify()).toBe(true);
    expect(nativeParse).toHaveBeenCalledWith("  {\"new\":2}  ");
    expect(useJsonEditor.getState().text).toBe("{\"new\":2}");
  });

  it("does not substitute a tree patch's in-memory key order for the serialized text", () => {
    const { setText, setParseResult, setSortKeys, applyPatchAt, minify } =
      useJsonEditor.getState();
    const source = "{\"z\":1.2300,\"a\":2}";
    setText(source);
    setParseResult(structuredClone(parseJson(source)), []);
    setSortKeys(true);
    applyPatchAt("z", "set", parseJson("-0"));
    setSortKeys(false);
    expect(minify()).toBe(true);
    expect(useJsonEditor.getState().text).toBe("{\"a\":2,\"z\":-0}");
  });

  it("treats parsed whitespace as invalid for transformations, but accepts JSON null", () => {
    const { setText, setParseResult, format, minify } = useJsonEditor.getState();
    const whitespace = " \n\t";
    setText(whitespace);
    setParseResult(null, []);
    expect(format()).toBe(false);
    expect(minify()).toBe(false);
    expect(useJsonEditor.getState().text).toBe(whitespace);

    setText(" null ");
    setParseResult(null, []);
    expect(format()).toBe(true);
    expect(useJsonEditor.getState().text).toBe("null");
  });
});
