"use client";

import { useEffect, useRef } from "react";
import { Compartment, EditorState } from "@codemirror/state";
import { EditorView, lineNumbers, keymap } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { json, jsonParseLinter } from "@codemirror/lang-json";
import { linter, lintGutter } from "@codemirror/lint";
import { autocompletion } from "@codemirror/autocomplete";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { color, oneDarkHighlightStyle, oneDarkTheme } from "@codemirror/theme-one-dark";
import { useTheme } from "next-themes";
import { bindJsonDocument } from "@/lib/json/editor-sync";
import { useJsonEditor } from "@/lib/stores/json-editor";
import { cn } from "@/lib/utils";

const theme = new Compartment();
const darkTheme = [
  oneDarkTheme,
  syntaxHighlighting(HighlightStyle.define(
    oneDarkHighlightStyle.specs.map((spec) =>
      spec.color === color.coral ? { ...spec, color: "#f88791" } : spec,
    ),
  )),
];

export function TextView({ panel }: { panel: boolean }) {
  const { forcedTheme, resolvedTheme } = useTheme();
  const isDark = (forcedTheme ?? resolvedTheme) === "dark";
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const binding = bindJsonDocument(useJsonEditor);
    const state = EditorState.create({
      doc: binding.doc,
      extensions: [
        lineNumbers(),
        history(),
        json(),
        linter(jsonParseLinter()),
        lintGutter(),
        autocompletion(),
        EditorView.contentAttributes.of({ "aria-label": "JSON input" }),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        EditorView.theme({
          "&": { fontSize: "13px", backgroundColor: "hsl(var(--background))" },
          ".cm-gutters": {
            backgroundColor: "hsl(var(--background))",
            color: "hsl(var(--muted-foreground))",
          },
          ".cm-content": {
            fontFamily:
              "var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace",
          },
          ".cm-scroller": {
            scrollbarWidth: "thin",
            scrollbarColor: "rgba(255,255,255,0.2) transparent",
          },
        }),
        EditorView.lineWrapping,
        EditorView.updateListener.of(binding.onUpdate),
        theme.of([]),
      ],
    });
    const view = new EditorView({ state, parent: containerRef.current });
    viewRef.current = view;
    const unsubscribe = binding.subscribe(view);
    return () => {
      unsubscribe();
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  useEffect(() => {
    viewRef.current?.dispatch({ effects: theme.reconfigure(isDark ? darkTheme : []) });
  }, [isDark]);

  return (
    <div
      ref={containerRef}
      onDropCapture={(event) => {
        if (event.dataTransfer.files.length) event.preventDefault();
      }}
      className={cn(
        "overflow-auto rounded-md border",
        panel
          ? "h-[calc(100dvh-20.75rem)] min-h-[200px] max-lg:[&>.cm-editor]:h-full"
            + " lg:h-[60dvh] lg:min-h-[240px]"
          : "h-[var(--json-document-height)] [&>.cm-editor]:h-full [&_.cm-content]:py-2",
      )}
    />
  );
}
