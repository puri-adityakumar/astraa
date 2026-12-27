import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createJsonDraftStorage } from "@/lib/json/draft-storage";
import { DEFAULT_STATE, MAX_PERSIST_BYTES } from "@/lib/json/defaults";
import { parseJson } from "@/lib/json/numbers";
import { applyPatch } from "@/lib/json/patch";
import { serialize } from "@/lib/json/serialize";
import type {
  ConvertFormat,
  Diagnostic,
  GenerateFormat,
  IndentOption,
  JsonValue,
  PatchOp,
  View,
} from "@/lib/json/types";

export type JsonEditorState = {
  schemaVersion: 1;
  text: string;
  view: View;
  indent: IndentOption;
  sortKeys: boolean;
  filename: string;
  parsedValue: JsonValue | null;
  diagnostics: Diagnostic[];
  parsedAt: number;
  expanded: string[];
  convertFormat: ConvertFormat;
  generateFormat: GenerateFormat;
};

type Actions = {
  setText: (text: string, source?: "file") => boolean;
  setView: (view: View) => void;
  setIndent: (indent: IndentOption) => void;
  setSortKeys: (on: boolean) => void;
  setFilename: (name: string) => void;
  setParseResult: (value: JsonValue | null, diagnostics: Diagnostic[]) => void;
  setExpanded: (paths: string[]) => void;
  togglePath: (path: string) => void;
  setConvertFormat: (f: ConvertFormat) => void;
  setGenerateFormat: (f: GenerateFormat) => void;
  format: () => boolean;
  minify: () => boolean;
  sortKeysAction: () => boolean;
  applyPatchAt: (path: string, op: PatchOp, value?: JsonValue) => void;
  reset: () => void;
};

export type JsonEditorStore = JsonEditorState & Actions & {
  treeRevision: number;
  draftReady: boolean;
  parsedText: string | null;
};

export function documentState(state: JsonEditorState): "pending" | "empty" | "invalid" | "valid" {
  if (state.parsedAt === 0) return "pending";
  if (state.diagnostics.length > 0) return "invalid";
  if (state.parsedValue === null && !state.text.trim()) return "empty";
  return "valid";
}

function replaceText(state: JsonEditorStore, text: string) {
  return {
    text,
    treeRevision: state.parsedAt > 0 ? state.treeRevision + 1 : state.treeRevision,
    ...(text !== state.text && { parsedAt: 0, diagnostics: [], parsedText: null }),
  };
}

function readDocument(state: JsonEditorStore): JsonValue {
  if (state.parsedText === state.text && documentState(state) === "valid") {
    return state.parsedValue;
  }
  return parseJson(state.text);
}

function formatDocument(state: JsonEditorStore, indent: IndentOption | 0, sortKeys: boolean) {
  if (!state.draftReady) return false;
  try {
    state.setText(serialize(readDocument(state), { indent, sortKeys }));
    return true;
  } catch {
    return false;
  }
}

const initialState: JsonEditorState = {
  schemaVersion: 1,
  text: DEFAULT_STATE.text,
  view: DEFAULT_STATE.view,
  indent: DEFAULT_STATE.indent,
  sortKeys: DEFAULT_STATE.sortKeys,
  filename: DEFAULT_STATE.filename,
  parsedValue: DEFAULT_STATE.parsedValue,
  diagnostics: DEFAULT_STATE.diagnostics,
  parsedAt: DEFAULT_STATE.parsedAt,
  expanded: DEFAULT_STATE.expanded,
  convertFormat: DEFAULT_STATE.convertFormat,
  generateFormat: DEFAULT_STATE.generateFormat,
};

export function stripVolatile(state: JsonEditorState): JsonEditorState {
  const text =
    state.text.length > MAX_PERSIST_BYTES
      ? state.text.slice(0, MAX_PERSIST_BYTES)
      : state.text;
  return { ...state, text, parsedValue: null, diagnostics: [], parsedAt: 0 };
}

export const useJsonEditor = create<JsonEditorStore>()(
  persist(
    (set, get) => ({
      ...initialState,
      treeRevision: 0,
      draftReady: false,
      parsedText: null,
      setText: (text, source) => {
        const state = get();
        if (state.view === "compare") return false;
        if (!state.draftReady || text !== state.text || source === "file") {
          set({ ...replaceText(state, text), draftReady: true });
        }
        return true;
      },
      setView: (view) => set({ view }),
      setIndent: (indent) => set({ indent }),
      setSortKeys: (sortKeys) => set({ sortKeys }),
      setFilename: (filename) => set({ filename }),
      setParseResult: (parsedValue, diagnostics) => {
        const { text, parsedAt } = get();
        set({ parsedValue, diagnostics, parsedAt: parsedAt + 1, parsedText: text });
      },
      setExpanded: (expanded) => set({ expanded }),
      togglePath: (path) => {
        const expanded = get().expanded;
        set({
          expanded: expanded.includes(path)
            ? expanded.filter((p) => p !== path)
            : [...expanded, path],
        });
      },
      setConvertFormat: (convertFormat) => set({ convertFormat }),
      setGenerateFormat: (generateFormat) => set({ generateFormat }),
      format: () => {
        const state = get();
        return formatDocument(state, state.indent, state.sortKeys);
      },
      minify: () => formatDocument(get(), 0, false),
      sortKeysAction: () => {
        const state = get();
        if (!state.draftReady) return false;
        try {
          const value = readDocument(state);
          const sorted = serialize(value, { indent: state.indent, sortKeys: true });
          set({ ...replaceText(state, sorted), sortKeys: true });
          return true;
        } catch {
          return false;
        }
      },
      applyPatchAt: (path, op, value) => {
        const { parsedValue, indent, sortKeys } = get();
        if (documentState(get()) !== "valid") return;
        const next = applyPatch(parsedValue, path, op, value);
        set({ text: serialize(next, { indent, sortKeys }), parsedValue: next, parsedText: null });
      },
      reset: () => {
        const { text, parsedAt, parsedValue, diagnostics, parsedText } = get();
        set({
          ...initialState,
          treeRevision: get().treeRevision + 1,
          parsedText: text === initialState.text ? parsedText : null,
          ...(text === initialState.text && { parsedAt, parsedValue, diagnostics }),
        });
      },
    }),
    {
      name: "json-editor",
      version: 1,
      storage: createJsonDraftStorage(),
      merge: (saved, current) => ({
        ...current,
        ...(saved as JsonEditorState | undefined),
        parsedText: null,
        draftReady: true,
      }),
      partialize: (state) => {
        const persistable: JsonEditorState = {
          schemaVersion: state.schemaVersion,
          text: state.text,
          view: state.view,
          indent: state.indent,
          sortKeys: state.sortKeys,
          filename: state.filename,
          parsedValue: state.parsedValue,
          diagnostics: state.diagnostics,
          parsedAt: state.parsedAt,
          expanded: state.expanded,
          convertFormat: state.convertFormat,
          generateFormat: state.generateFormat,
        };
        return { ...stripVolatile(persistable), draftReady: state.draftReady };
      },
    },
  ),
);
