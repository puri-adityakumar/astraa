"use client";

import { useCallback, useEffect } from "react";
import { useToast } from "@/components/ui/use-toast";
import { copyToClipboard } from "@/lib/clipboard";
import { logError } from "@/lib/error-handler";
import { jsonCommandHelp, parseJsonCommand } from "@/lib/json/commands";
import { repair } from "@/lib/json/repair";
import {
  MAX_DOCUMENT_BYTES,
  readFileAsText,
  validateFile,
} from "@/lib/json/validators";
import type { ConvertFormat, GenerateFormat, View } from "@/lib/json/types";
import { useJsonEditor } from "@/lib/stores/json-editor";
import { useJsonTerminal } from "./json-terminal-context";

/**
 * One handler set for every entry point: chips, the command line, F-keys and
 * the legacy Ctrl/Cmd shortcuts all funnel through these. Successes write a
 * short line to the shared status message; failures keep using the existing
 * toasts — never both for the same event (DECISION #8).
 *
 * runCommand returns a payload for the command bar's bounded response block
 * (help text, grammar errors, the clear warning) or null when the feedback
 * already went to the status line or a toast.
 */
export type JsonActions = {
  format: () => void;
  minify: () => void;
  repair: () => void;
  sortKeys: () => void;
  copy: () => void;
  download: () => void;
  upload: (file: File) => void;
  validate: () => void;
  setView: (view: View) => void;
  togglePanes: () => void;
  convert: (format: ConvertFormat) => void;
  generate: (format: GenerateFormat) => void;
  clear: () => void;
  runCommand: (input: string) => string | null;
};

export function useJsonActions(panesUnavailable: string | null): JsonActions {
  const { toast } = useToast();
  const { panesOpen, togglePanes, setLastMessage } = useJsonTerminal();

  const formatAction = useJsonEditor((s) => s.format);
  const minifyAction = useJsonEditor((s) => s.minify);
  const sortKeysAction = useJsonEditor((s) => s.sortKeysAction);
  const setViewAction = useJsonEditor((s) => s.setView);
  const setText = useJsonEditor((s) => s.setText);
  const setConvertFormat = useJsonEditor((s) => s.setConvertFormat);
  const setGenerateFormat = useJsonEditor((s) => s.setGenerateFormat);

  const draftPending = useCallback(() => {
    if (useJsonEditor.getState().draftReady) return false;
    setLastMessage("Command skipped during draft loading. Try again.");
    return true;
  }, [setLastMessage]);

  const format = useCallback(() => {
    if (draftPending()) return;
    const before = useJsonEditor.getState().text;
    const formatted = formatAction();
    const after = useJsonEditor.getState().text;
    if (after !== before) {
      setLastMessage("formatted");
      return;
    }
    try {
      if (!formatted) JSON.parse(after);
      setLastMessage("already formatted");
    } catch {
      setLastMessage("cannot format — invalid JSON");
    }
  }, [draftPending, formatAction, setLastMessage]);

  const minify = useCallback(() => {
    if (draftPending()) return;
    const before = useJsonEditor.getState().text;
    const minified = minifyAction();
    const after = useJsonEditor.getState().text;
    if (after !== before) {
      setLastMessage("minified");
      return;
    }
    try {
      if (!minified) JSON.parse(after);
      setLastMessage("already minified");
    } catch {
      setLastMessage("cannot minify — invalid JSON");
    }
  }, [draftPending, minifyAction, setLastMessage]);

  const repairAction = useCallback(() => {
    if (draftPending()) return;
    void (async () => {
      const { text } = useJsonEditor.getState();
      const result = await repair(text);
      if (useJsonEditor.getState().text !== text) return;
      if (result.ok) {
        setText(result.text);
        setLastMessage("repaired");
      } else {
        toast({
          title: "Could not repair",
          description: result.error,
          variant: "destructive",
        });
      }
    })();
  }, [draftPending, setText, toast, setLastMessage]);

  const sortKeys = useCallback(() => {
    if (draftPending()) return;
    const before = useJsonEditor.getState().text;
    if (!sortKeysAction()) {
      setLastMessage("sort: invalid JSON");
    } else if (useJsonEditor.getState().text !== before) {
      setLastMessage("keys sorted");
    } else {
      setLastMessage("keys already sorted");
    }
  }, [draftPending, sortKeysAction, setLastMessage]);

  const copy = useCallback(() => {
    if (draftPending()) return;
    void (async () => {
      const result = await copyToClipboard(useJsonEditor.getState().text);
      if (result.success) {
        setLastMessage("copied to clipboard");
      } else {
        toast({
          title: "Copy failed",
          description: result.error,
          variant: "destructive",
        });
      }
    })();
  }, [draftPending, toast, setLastMessage]);

  const download = useCallback(() => {
    if (draftPending()) return;
    const { text, filename } = useJsonEditor.getState();
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 0);
    setLastMessage(`saved ${filename}`);
  }, [draftPending, setLastMessage]);

  const upload = useCallback(
    (file: File) => {
      void (async () => {
        const check = validateFile(file);
        if (!check.ok) {
          toast({
            title: "File rejected",
            description:
              check.reason === "size"
                ? `Max ${Math.round(MAX_DOCUMENT_BYTES / 1024 / 1024)} MB.`
                : "Only .json files supported.",
            variant: "destructive",
          });
          return;
        }
        try {
          const content = await readFileAsText(file);
          setText(content, "file");
          setLastMessage(`loaded ${file.name}`);
        } catch (e) {
          logError(e, { context: "json-editor/upload" });
          toast({ title: "Upload failed", variant: "destructive" });
        }
      })();
    },
    [setText, toast, setLastMessage],
  );

  const validate = useCallback(() => {
    if (draftPending()) return;
    const { text } = useJsonEditor.getState();
    if (text.trim() === "") {
      setLastMessage("nothing to validate — empty document");
      return;
    }
    try {
      JSON.parse(text);
      setLastMessage("valid JSON");
    } catch (e) {
      const reason = e instanceof Error ? e.message : String(e);
      setLastMessage(`invalid — ${reason}`);
    }
  }, [draftPending, setLastMessage]);

  const setView = useCallback(
    (view: View) => {
      setViewAction(view);
      setLastMessage(`view: ${view}`);
    },
    [setViewAction, setLastMessage],
  );

  const convert = useCallback(
    (format: ConvertFormat) => {
      setConvertFormat(format);
      setViewAction("convert");
      setLastMessage(`convert: ${format}`);
    },
    [setConvertFormat, setViewAction, setLastMessage],
  );

  const generate = useCallback(
    (format: GenerateFormat) => {
      setGenerateFormat(format);
      setViewAction("generate");
      setLastMessage(`generate: ${format}`);
    },
    [setGenerateFormat, setViewAction, setLastMessage],
  );

  const clear = useCallback(() => {
    if (draftPending()) return;
    useJsonEditor.getState().reset();
    setLastMessage("cleared");
  }, [draftPending, setLastMessage]);

  const runCommand = useCallback(
    (input: string): string | null => {
      const result = parseJsonCommand(input);
      if (result.kind === "empty") return null;
      if (result.kind === "unknown") {
        const hint = result.suggestion
          ? ` — did you mean "${result.suggestion}"?`
          : "";
        return `unknown command: ${result.input}${hint} — type help for the list`;
      }
      const { name, args } = result.command;
      switch (name) {
        case "fmt":
          format();
          return null;
        case "min":
          minify();
          return null;
        case "validate":
          validate();
          return null;
        case "repair":
          repairAction();
          return null;
        case "sort":
          sortKeys();
          return null;
        case "copy":
          copy();
          return null;
        case "download":
          download();
          return null;
        case "upload":
          // The command bar intercepts "upload" to open its file picker.
          setLastMessage("upload: choose a JSON file");
          return null;
        case "tree":
        case "text":
        case "compare":
          setView(name);
          return null;
        case "gen": {
          const arg = args[0];
          if (arg !== "typescript" && arg !== "zod" && arg !== "json-schema") {
            return "gen needs a format: gen ts|zod|json-schema";
          }
          generate(arg);
          return null;
        }
        case "conv": {
          const arg = args[0];
          if (arg !== "yaml" && arg !== "csv" && arg !== "markdown") {
            return "conv needs a format: conv yaml|csv|md";
          }
          convert(arg);
          return null;
        }
        case "panes":
          if (panesUnavailable) return panesUnavailable;
          togglePanes();
          setLastMessage(panesOpen ? "panes: collapsed" : "panes: expanded");
          return null;
        case "help":
          return jsonCommandHelp();
        case "clear": {
          if (args[0] !== "confirm") {
            return "clear wipes the whole document — type \"clear confirm\" to really do it";
          }
          clear();
          return null;
        }
        default:
          return null;
      }
    },
    [
      format,
      minify,
      validate,
      repairAction,
      sortKeys,
      copy,
      download,
      setView,
      convert,
      generate,
      clear,
      togglePanes,
      panesOpen,
      panesUnavailable,
      setLastMessage,
    ],
  );

  return {
    format,
    minify,
    repair: repairAction,
    sortKeys,
    copy,
    download,
    upload,
    validate,
    setView,
    togglePanes,
    convert,
    generate,
    clear,
    runCommand,
  };
}

/**
 * Keyboard targets that belong to the JSON tool surface: inside the tool
 * root, inside the terminal panel that hosts it, or — when no panel shell
 * is mounted — the page's main content (neutral clicks focus the skip-link
 * `main#main-content` wrapper, an ancestor of the tool that sits outside
 * the tool root).
 */
export function isJsonToolTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest("[data-json-tool]") !== null) return true;
  const panel = document.querySelector("[data-term-panel]");
  if (panel !== null) return panel.contains(target);
  return target.closest("main") !== null;
}

/**
 * Legacy text-editing shortcuts, preserved verbatim from the retired
 * toolbar: Ctrl/Cmd+S formats, +M minifies, +K sorts keys. Active only when
 * the key event happens on the JSON tool surface (see isJsonToolTarget), so
 * panels and the page behave identically. Mount once per tool instance (the
 * command bar does it).
 */
export function useJsonShortcuts(actions: {
  format: () => void;
  minify: () => void;
  sortKeys: () => void;
}): void {
  const { format, minify, sortKeys } = actions;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target;
      if (!isJsonToolTarget(target)) return;
      const mod = e.metaKey || e.ctrlKey;
      if (!mod || e.shiftKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (useJsonEditor.getState().view === "compare") {
        if (key === "s" || key === "m" || key === "k") e.preventDefault();
        return;
      }
      if (key === "s") {
        e.preventDefault();
        format();
      } else if (key === "m") {
        e.preventDefault();
        minify();
      } else if (key === "k") {
        e.preventDefault();
        sortKeys();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [format, minify, sortKeys]);
}
