import { history, undoDepth } from "@codemirror/commands";
import { EditorState, type TransactionSpec } from "@codemirror/state";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useJsonEditor } from "@/lib/stores/json-editor";
import { DEFAULT_STATE } from "./defaults";
import { createJsonDraftStorage } from "./draft-storage";
import { bindJsonDocument } from "./editor-sync";

const saved = "{\"seed\":9007199254740993,\"a\":1e400}";
const backup = "{\"edited\":1.2300,\"a\":-0}";
const storage = useJsonEditor.persist.getOptions().storage;
const session = new Map<string, string>();
const key = "json-editor:pending";
let durable: string | null;
let unsubscribe: () => void;

function snapshot(text: string, savedAt: number): string {
  return JSON.stringify({ version: 1, savedAt, state: { ...DEFAULT_STATE, text } });
}

function reload() {
  useJsonEditor.persist.setOptions({
    storage: createJsonDraftStorage({
      getItem: async () => durable,
      setItem: async (_, value) => { durable = value; },
      removeItem: async () => { durable = null; },
    }),
  });
  useJsonEditor.setState(useJsonEditor.getInitialState(), true);
  return useJsonEditor.persist.rehydrate();
}

function mount() {
  const binding = bindJsonDocument(useJsonEditor);
  let state = EditorState.create({ doc: binding.doc, extensions: [history()] });
  const view = {
    get state() { return state; },
    dispatch(spec: TransactionSpec) {
      const tr = state.update(spec);
      state = tr.state;
      binding.onUpdate({ docChanged: tr.docChanged, transactions: [tr], state });
    },
  };
  unsubscribe = binding.subscribe(view);
  return view;
}

beforeEach(() => {
  durable = snapshot(saved, 1);
  session.clear();
  vi.stubGlobal("window", Object.assign(new EventTarget(), {
    sessionStorage: {
      getItem: (name: string) => session.get(name) ?? null,
      setItem: (name: string, value: string) => session.set(name, value),
      removeItem: (name: string) => session.delete(name),
    },
  }));
});

afterEach(() => {
  unsubscribe?.();
  useJsonEditor.persist.setOptions({ storage });
  vi.unstubAllGlobals();
});

describe("JSON editor startup", () => {
  it("mounts the live draft rather than the server sample after a fast read", async () => {
    await reload();
    expect(useJsonEditor.getInitialState().text).toBe(DEFAULT_STATE.text);
    const view = mount();
    expect(view.state.doc.toString()).toBe(saved);
    expect(durable).toBe(snapshot(saved, 1));
    expect(undoDepth(view.state)).toBe(0);
  });

  it.each(["format", "minify", "sortKeysAction"] as const)(
    "ignores early %s and never echoes the sample over a newer backup",
    async (action) => {
      session.set(key, snapshot(backup, 2));
      const pending = reload();
      const view = mount();
      expect(view.state.doc.toString()).toBe("");
      useJsonEditor.getState()[action]();
      expect(durable).toBe(snapshot(saved, 1));
      await pending;
      expect(view.state.doc.toString()).toBe(backup);
      expect(undoDepth(view.state)).toBe(0);
      expect(session.size).toBe(0);
      expect(durable).toBe(snapshot(backup, 2));
      unsubscribe();
      await reload();
      expect(mount().state.doc.toString()).toBe(backup);
    },
  );

  it.each([saved, "null", DEFAULT_STATE.text])(
    "lets an intentional paste win over pending restoration (%#)",
    async (text) => {
      session.set(key, snapshot(backup, 2));
      const pending = reload();
      const view = mount();
      view.dispatch({ changes: { from: 0, insert: text }, userEvent: "input.paste" });
      window.dispatchEvent(new Event("pagehide"));
      expect(JSON.parse(session.get(key)!).state.text).toBe(text);
      await pending;
      expect(view.state.doc.toString()).toBe(text);
      expect(JSON.parse(durable!).state).toEqual({ ...DEFAULT_STATE, text });
      expect(undoDepth(view.state)).toBe(1);
      unsubscribe();
      await reload();
      expect(mount().state.doc.toString()).toBe(text);
    },
  );

  it("allows a transformation of fresh input before the old read resolves", async () => {
    const pending = reload();
    const view = mount();
    view.dispatch({ changes: { from: 0, insert: "  null  " } });
    useJsonEditor.getState().minify();
    await pending;
    expect(view.state.doc.toString()).toBe("null");
    expect(JSON.parse(durable!).state.text).toBe("null");
    expect(undoDepth(view.state)).toBe(2);
  });
});
