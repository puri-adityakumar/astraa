import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { HighlightStyle, StreamLanguage, syntaxHighlighting } from "@codemirror/language";
import { stex } from "@codemirror/legacy-modes/mode/stex";
import { searchKeymap } from "@codemirror/search";
import { EditorView, highlightActiveLine, keymap, lineNumbers } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { useEffect, useRef, type RefObject } from "react";

import { updateDraft, useLatex } from "@/lib/stores/latex";

type Props = {
  editorRef: RefObject<EditorView | null>;
  compile: () => void;
};

const colors = HighlightStyle.define([
  { tag: [tags.tagName, tags.keyword], color: "var(--tex-command)", fontWeight: "500" },
  { tag: [tags.bracket, tags.comment], color: "hsl(var(--muted-foreground))" },
  { tag: [tags.atom, tags.number, tags.string], color: "var(--tex-value)" },
  { tag: [tags.special(tags.variableName), tags.attributeName], color: "var(--tex-math)" },
]);

export function Source({ editorRef, compile }: Props): React.JSX.Element {
  const host = useRef<HTMLDivElement>(null);
  const shortcut = useRef(compile);
  useEffect(() => { shortcut.current = compile; }, [compile]);
  useEffect(() => {
    const view = new EditorView({
      parent: host.current!,
      doc: useLatex.getState().draft.source,
      extensions: [
        history(), lineNumbers(), highlightActiveLine(), EditorView.lineWrapping,
        StreamLanguage.define(stex), syntaxHighlighting(colors),
        keymap.of([
          { key: "Mod-Enter", run: () => { shortcut.current(); return true; } },
          ...defaultKeymap, ...historyKeymap, ...searchKeymap,
        ]),
        EditorView.contentAttributes.of({
          "aria-label": "LaTeX source", spellcheck: "false", autocorrect: "off",
          autocapitalize: "off", "data-gramm": "false",
        }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) {
            updateDraft({ ...useLatex.getState().draft, source: u.state.doc.toString() });
          }
        }),
        EditorView.theme({
          "&": { height: "100%" },
          "&.cm-focused": { outline: "2px solid hsl(var(--ring))", outlineOffset: "-2px" },
          ".cm-scroller": {
            fontFamily: '"IBM Plex Mono", monospace', fontSize: "14px", lineHeight: "1.68",
            overscrollBehavior: "contain",
          },
          ".cm-content": { padding: "16px 0 50px", caretColor: "hsl(var(--primary))" },
          ".cm-line": { padding: "0 14px" },
          ".cm-activeLine": { backgroundColor: "hsl(var(--muted))" },
          ".cm-gutters": {
            border: "none", backgroundColor: "transparent", color: "hsl(var(--muted-foreground))",
          },
          ".cm-lineNumbers .cm-gutterElement": { minWidth: "2.6rem", paddingRight: "6px" },
          ".cm-panels, .cm-textfield, .cm-button": {
            background: "hsl(var(--card))", color: "hsl(var(--foreground))",
          },
          "@media (max-width: 767px)": {
            ".cm-scroller": { fontSize: "16px", lineHeight: "1.55" },
            ".cm-line": { padding: "0 8px" },
          },
        }),
      ],
    });
    editorRef.current = view;
    return () => { view.destroy(); editorRef.current = null; };
  }, [editorRef]);
  return (
    <div
      ref={host}
      className="min-h-0 flex-1 overflow-hidden [--tex-command:#2349bf] [--tex-math:#994603]
        [--tex-value:#007269] dark:[--tex-command:#95b8ff] dark:[--tex-math:#ffda4b]
        dark:[--tex-value:#7adbc0]"
    />
  );
}
