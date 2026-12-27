"use client";

import { useEffect, useRef } from "react";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { json } from "@codemirror/lang-json";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { color, oneDarkHighlightStyle } from "@codemirror/theme-one-dark";
import { EditorView, keymap, placeholder } from "@codemirror/view";
import { exceedsCompareLimit, MAX_COMPARE_BYTES } from "@/lib/json/compare";
import { cn } from "@/lib/utils";

const highlight = HighlightStyle.define(
  oneDarkHighlightStyle.specs.map((spec) => {
    if (spec.color === color.coral) {
      return {
        tag: spec.tag,
        color: "color-mix(in srgb, hsl(var(--destructive)), hsl(var(--foreground)))",
      };
    }
    if (spec.color === color.sage) {
      return {
        tag: spec.tag,
        color: "color-mix(in srgb, hsl(var(--success)) 75%, hsl(var(--foreground)))",
      };
    }
    if (spec.color === color.ivory) return { tag: spec.tag, class: "text-foreground" };
    return { tag: spec.tag, class: "text-primary" };
  }),
);

type CompareEditorProps = {
  value: string;
  onChange?: (text: string) => void;
  onLimit?: () => void;
};

export function CompareEditor({ value, onChange, onLimit }: CompareEditorProps): React.JSX.Element {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorView>(null);
  const readOnly = !onChange;

  useEffect(() => {
    if (!host.current) return;
    const view = new EditorView({
      parent: host.current,
      extensions: [
        json(),
        syntaxHighlighting(highlight),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({
          "aria-label": readOnly ? "Current JSON" : "Compare with",
          "aria-readonly": String(readOnly),
          tabindex: "0",
          spellcheck: "false",
          autocorrect: "off",
          autocapitalize: "off",
        }),
        EditorState.readOnly.of(readOnly),
        EditorView.editable.of(!readOnly),
        placeholder(readOnly ? "Add JSON in Text first." : "Paste JSON or open a file…"),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        history(),
        EditorState.changeFilter.of((transaction) => {
          if (!transaction.docChanged || transaction.newDoc.length <= MAX_COMPARE_BYTES / 3) {
            return true;
          }
          if (!exceedsCompareLimit(transaction.newDoc.toString())) return true;
          onLimit?.();
          return false;
        }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChange?.(update.state.doc.toString());
        }),
      ],
    });
    editor.current = view;
    return () => {
      view.destroy();
      editor.current = null;
    };
  }, [onChange, onLimit, readOnly]);

  useEffect(() => {
    const view = editor.current;
    if (!view || view.state.doc.toString() === value) return;
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: value },
      selection: { anchor: 0 },
      scrollIntoView: true,
    });
  }, [value]);

  return (
    <div
      ref={host}
      className={cn(
        "h-28 overflow-hidden rounded-md border bg-background md:h-36",
        "focus-within:ring-2 focus-within:ring-ring [&_.cm-editor]:h-full",
        "[&_.cm-editor]:outline-none [&_.cm-content]:p-2.5 md:[&_.cm-content]:p-3",
        "[&_.cm-content]:font-mono [&_.cm-content]:text-[13px] [&_.cm-content]:leading-[1.65]",
        "md:[&_.cm-content]:text-[15px] [&_.cm-content]:caret-foreground",
        "[&_.cm-placeholder]:text-muted-foreground [&_.cm-scroller]:[scrollbar-width:thin]",
      )}
    />
  );
}
