import { describe, it, expect, beforeEach } from "vitest";
import { documentState, useJsonEditor, stripVolatile } from "./json-editor";
import { parseJson } from "@/lib/json/numbers";
import { DEFAULT_STATE } from "@/lib/json/defaults";

describe("useJsonEditor", () => {
  beforeEach(() => {
    useJsonEditor.getState().reset();
  });

  it("hydrates with defaults", () => {
    const s = useJsonEditor.getState();
    expect(s.view).toBe(DEFAULT_STATE.view);
    expect(s.text).toBe(DEFAULT_STATE.text);
  });

  it("setText updates text", () => {
    useJsonEditor.getState().setText('{"x":1}');
    expect(useJsonEditor.getState().text).toBe('{"x":1}');
  });

  it("setView updates view", () => {
    useJsonEditor.getState().setView("tree");
    expect(useJsonEditor.getState().view).toBe("tree");
  });

  it("togglePath adds and removes from expanded set", () => {
    useJsonEditor.getState().togglePath("data");
    expect(useJsonEditor.getState().expanded).toContain("data");
    useJsonEditor.getState().togglePath("data");
    expect(useJsonEditor.getState().expanded).not.toContain("data");
  });

  it("reset returns to defaults", () => {
    useJsonEditor.getState().setText("changed");
    useJsonEditor.getState().reset();
    expect(useJsonEditor.getState().text).toBe(DEFAULT_STATE.text);
  });

  it("keeps the matching parse when clear resets an unchanged sample", () => {
    const store = useJsonEditor.getState();
    const sample = JSON.parse(DEFAULT_STATE.text);
    store.setParseResult(sample, []);
    store.setView("tree");
    store.setExpanded([]);
    store.reset();
    const state = useJsonEditor.getState();
    expect(state.parsedAt).toBeGreaterThan(0);
    expect(state.parsedValue).toEqual(sample);
    expect(state.view).toBe(DEFAULT_STATE.view);
    expect(state.expanded).toEqual(DEFAULT_STATE.expanded);
  });

  it("drops the previous document's parse when clear changes the text", () => {
    const store = useJsonEditor.getState();
    store.setText('{"x":1}');
    store.setParseResult({ x: 1 }, []);
    store.reset();
    expect(useJsonEditor.getState()).toMatchObject({
      text: DEFAULT_STATE.text,
      parsedValue: null,
      parsedAt: 0,
    });
  });

  it("does not apply stale tree actions while a new text edit is parsing", () => {
    const store = useJsonEditor.getState();
    store.setText('{"x":1}');
    store.setParseResult({ x: 1 }, []);
    store.setText('{"x":2,"keep":true}');
    store.applyPatchAt("x", "set", 1);
    store.applyPatchAt("x", "remove");
    expect(useJsonEditor.getState().text).toBe('{"x":2,"keep":true}');
    store.setParseResult({ x: 2, keep: true }, []);
    store.applyPatchAt("x", "set", 3);
    expect(JSON.parse(useJsonEditor.getState().text)).toEqual({ x: 3, keep: true });
  });

  it("preserves consecutive tree edits without waiting for the worker", () => {
    const store = useJsonEditor.getState();
    store.setText('{"x":1,"y":2}');
    store.setParseResult({ x: 1, y: 2 }, []);
    store.applyPatchAt("x", "set", 3);
    store.applyPatchAt("y", "remove");
    expect(JSON.parse(useJsonEditor.getState().text)).toEqual({ x: 3 });
  });

  it("invalidates open tree forms before parsing a replacement at the same path", () => {
    const store = useJsonEditor.getState();
    store.setText('{"x":1}');
    store.setParseResult({ x: 1 }, []);
    const oldRevision = useJsonEditor.getState().treeRevision;
    const replacement = { x: { name: "new" }, keep: "newFile" };
    store.setText(JSON.stringify(replacement), "file");
    const pending = useJsonEditor.getState();
    expect(pending.treeRevision).not.toBe(oldRevision);
    expect(pending.parsedAt).toBe(0);
    store.setParseResult(replacement, []);
    expect(useJsonEditor.getState().treeRevision).toBe(pending.treeRevision);
    store.applyPatchAt("x.name", "set", "edited");
    store.applyPatchAt("fresh", "add", "yes");
    expect(useJsonEditor.getState().treeRevision).toBe(pending.treeRevision);
    expect(JSON.parse(useJsonEditor.getState().text)).toEqual({
      x: { name: "edited" },
      keep: "newFile",
      fresh: "yes",
    });
  });

  it("invalidates drafts on identical file imports but not CodeMirror echoes", () => {
    const store = useJsonEditor.getState();
    store.setText('{"x":1}');
    store.setParseResult({ x: 1 }, []);
    const { text, treeRevision } = useJsonEditor.getState();
    store.setText(text);
    expect(useJsonEditor.getState().treeRevision).toBe(treeRevision);
    store.setText(text, "file");
    expect(useJsonEditor.getState().treeRevision).not.toBe(treeRevision);
    expect(useJsonEditor.getState().parsedAt).toBeGreaterThan(0);
  });

  it("distinguishes an invalid sort from a successful no-op", () => {
    const store = useJsonEditor.getState();
    store.setText("{");
    expect(store.sortKeysAction()).toBe(false);
    expect(useJsonEditor.getState().text).toBe("{");
    store.setText("{}");
    expect(store.sortKeysAction()).toBe(true);
    expect(useJsonEditor.getState().text).toBe("{}");
  });

  it("allows null edits only after a successful, non-empty parse", () => {
    const store = useJsonEditor.getState();
    store.setText(" ");
    store.setParseResult(null, []);
    expect(documentState(useJsonEditor.getState())).toBe("empty");
    store.applyPatchAt("", "set", 7);
    expect(useJsonEditor.getState().text).toBe(" ");
    store.setText("{");
    store.setParseResult(null, [{ severity: "error", message: "invalid" }]);
    expect(documentState(useJsonEditor.getState())).toBe("invalid");
    store.applyPatchAt("", "set", 7);
    expect(useJsonEditor.getState().text).toBe("{");
    store.setText("null");
    expect(documentState(useJsonEditor.getState())).toBe("pending");
    store.setParseResult(null, []);
    expect(documentState(useJsonEditor.getState())).toBe("valid");
    store.applyPatchAt("", "set", 7);
    expect(useJsonEditor.getState().text).toBe("7");
  });

  it("preserves numeric tokens through Tree, format, sort, minify and persistence", () => {
    const original = "{\"z\":1e400,\"id\":9007199254740993,\"small\":1e-400,\"a\":[-0,1.2300]}";
    const store = useJsonEditor.getState();
    store.setText(original);
    store.setParseResult(structuredClone(parseJson(original)), []);
    store.applyPatchAt("name", "add", "quoted 1.2300");
    store.applyPatchAt("name", "set", "changed");
    expect(useJsonEditor.getState().text).toContain("\"id\": 9007199254740993");
    store.applyPatchAt("name", "remove");
    store.format();
    store.minify();
    expect(useJsonEditor.getState().text).toBe(original);
    expect(store.sortKeysAction()).toBe(true);
    store.minify();
    expect(stripVolatile(useJsonEditor.getState()).text).toBe(
      "{\"a\":[-0,1.2300],\"id\":9007199254740993,\"small\":1e-400,\"z\":1e400}",
    );
  });

  it.each(["format", "minify", "sortKeysAction"] as const)(
    "%s uses current text rather than a stale parse",
    (action) => {
      const store = useJsonEditor.getState();
      store.setParseResult({ stale: true }, []);
      store.setText("{\"z\":2,\"a\":1}");
      store[action]();
      const text = useJsonEditor.getState().text;
      expect(JSON.parse(text)).toEqual({ z: 2, a: 1 });
      if (action === "minify") expect(text).toBe("{\"z\":2,\"a\":1}");
      if (action === "sortKeysAction") {
        expect(text.indexOf("\"a\"")).toBeLessThan(text.indexOf("\"z\""));
      }
    },
  );

  it.each(["format", "minify", "sortKeysAction"] as const)(
    "%s leaves incomplete current text intact",
    (action) => {
      const store = useJsonEditor.getState();
      store.setParseResult({ stale: true }, []);
      store.setText("{\"unfinished\":");
      store[action]();
      expect(useJsonEditor.getState().text).toBe("{\"unfinished\":");
    },
  );

  it.each(["format", "minify", "sortKeysAction"] as const)(
    "%s handles the valid JSON null value",
    (action) => {
      const store = useJsonEditor.getState();
      store.setText(" null ");
      store[action]();
      expect(useJsonEditor.getState().text).toBe("null");
    },
  );
});

describe("stripVolatile", () => {
  it("nulls parsedValue and diagnostics", () => {
    const state = {
      ...DEFAULT_STATE,
      parsedValue: { a: 1 },
      diagnostics: [{ severity: "error" as const, message: "x" }],
    };
    const out = stripVolatile(state);
    expect(out.parsedValue).toBeNull();
    expect(out.diagnostics).toEqual([]);
  });

  it("truncates text if longer than MAX_PERSIST_BYTES", () => {
    const big = "a".repeat(300 * 1024);
    const out = stripVolatile({ ...DEFAULT_STATE, text: big });
    expect(out.text.length).toBeLessThan(big.length);
  });
});
