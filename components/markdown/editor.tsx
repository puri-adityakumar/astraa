"use client";

import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { EditorState, Compartment } from "@codemirror/state";
import {
  EditorView,
  keymap,
  lineNumbers,
  drawSelection,
  highlightActiveLine,
  placeholder as cmPlaceholder,
} from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { search, searchKeymap, openSearchPanel, searchPanelOpen } from "@codemirror/search";
import { markdown } from "@codemirror/lang-markdown";

import { useReducedMotion } from "@/lib/animations/hooks";
import { cn } from "@/lib/utils";
import { getScrollEdges, getScrollMask } from "./scroll-container";

export type EditorHandle = {
  insertAtCursor: (text: string) => void;
  wrapSelection: (prefix: string, suffix?: string) => void;
  openSearch: () => void;
  scrollElement: () => HTMLElement | undefined;
};

type Props = {
  value: string;
  onChange: (value: string) => void;
  onDropFile?: (file: File) => void;
  focusOnMount: boolean;
  onEscape: (() => void) | null;
  panel?: boolean;
};

export const Editor = forwardRef<EditorHandle, Props>(function Editor(
  { value, onChange, onDropFile, focusOnMount, onEscape, panel = false },
  ref,
) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onDropRef = useRef(onDropFile);
  const initialFocus = useRef(focusOnMount);
  const reducedMotion = useReducedMotion();
  const [edges, setEdges] = useState({ up: false, down: false });

  useEffect(() => {
    onChangeRef.current = onChange;
    onDropRef.current = onDropFile;
  }, [onChange, onDropFile]);

  useEffect(() => {
    if (!hostRef.current) return;
    const themeCompartment = new Compartment();

    const zenTheme = panel
      ? EditorView.theme({
          "&": { height: "100%", backgroundColor: "transparent" },
          ".cm-scroller": { overscrollBehavior: "contain" },
          ".cm-search input[name='search'], .cm-search input[name='replace']": {
            maxWidth: "calc(100% - 2.5rem)",
          },
        })
      : EditorView.theme({
          "&": {
            height: "100%",
            backgroundColor: "transparent",
            color: "hsl(var(--foreground))",
          },
          "&.cm-focused": { outline: "none" },
          ".cm-scroller": {
            overscrollBehavior: "contain",
            justifyContent: "center",
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          },
          ".cm-scroller::-webkit-scrollbar": { display: "none" },
          ".cm-content": {
            flexGrow: "1",
            maxWidth: "46rem",
            minHeight: "100%",
            padding: "1.75rem 1.5rem 5rem 1.25rem",
            lineHeight: "1.75",
            caretColor: "hsl(var(--primary))",
          },
          ".cm-cursor, .cm-dropCursor": {
            borderLeftColor: "hsl(var(--primary))",
          },
          "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground": {
            backgroundColor: "hsl(var(--primary) / 0.18)",
          },
          ".cm-gutters": {
            backgroundColor: "transparent",
            borderRight: "1px solid hsl(var(--border) / 0.7)",
            color: "hsl(var(--muted-foreground) / 0.6)",
            userSelect: "none",
          },
          ".cm-lineNumbers .cm-gutterElement": {
            minWidth: "2.5rem",
            padding: "0 0.75rem 0 0.5rem",
          },
          ".cm-activeLine": {
            backgroundColor: "hsl(var(--muted) / 0.6)",
            borderRadius: "4px",
          },
          ".cm-activeLineGutter": {
            backgroundColor: "transparent",
            color: "hsl(var(--foreground))",
          },
          ".cm-placeholder": {
            color: "hsl(var(--muted-foreground) / 0.65)",
          },
          ".cm-panels": {
            backgroundColor: "hsl(var(--card))",
            color: "hsl(var(--foreground))",
            borderColor: "hsl(var(--border))",
          },
          ".cm-search input[name='search'], .cm-search input[name='replace']": {
            maxWidth: "calc(100% - 2.5rem)",
            backgroundColor: "hsl(var(--background))",
            color: "hsl(var(--foreground))",
            borderColor: "hsl(var(--border))",
            borderRadius: "6px",
          },
        });

    const state = EditorState.create({
      doc: value,
      extensions: [
        history(),
        lineNumbers(),
        drawSelection(),
        highlightActiveLine(),
        cmPlaceholder("Start writing Markdown… (drop images, $math$, ```mermaid``` supported)"),
        keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap, indentWithTab]),
        search(),
        markdown(),
        themeCompartment.of([]),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({
          "aria-label": "Markdown source",
          "aria-description": "Ctrl+M or Option+Shift+M on Mac toggles Tab navigation.",
        }),
        zenTheme,
        EditorView.updateListener.of((u) => {
          if (u.docChanged) {
            onChangeRef.current(u.state.doc.toString());
          }
        }),
        EditorView.domEventHandlers({
          drop(event) {
            const file = event.dataTransfer?.files?.[0];
            if (file?.type.startsWith("image/") && onDropRef.current) {
              event.preventDefault();
              onDropRef.current(file);
              return true;
            }
            return false;
          },
        }),
      ],
    });

    const view = new EditorView({ state, parent: hostRef.current });
    viewRef.current = view;
    if (initialFocus.current) view.contentDOM.focus({ preventScroll: true });

    let cleanupScroll: (() => void) | undefined;
    if (!panel) {
      const scroller = view.scrollDOM;
      const sync = () => {
        const next = getScrollEdges(scroller);
        setEdges((prev) => (prev.up === next.up && prev.down === next.down ? prev : next));
      };
      sync();
      scroller.addEventListener("scroll", sync, { passive: true });
      const ro = new ResizeObserver(sync);
      ro.observe(scroller);
      ro.observe(view.contentDOM);
      cleanupScroll = () => {
        scroller.removeEventListener("scroll", sync);
        ro.disconnect();
      };
    }

    return () => {
      cleanupScroll?.();
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  useImperativeHandle(
    ref,
    () => ({
      insertAtCursor: (text) => {
        const view = viewRef.current;
        if (!view) return;
        const { from, to } = view.state.selection.main;
        view.dispatch({
          changes: { from, to, insert: text },
          selection: { anchor: from + text.length },
        });
        view.focus();
      },
      wrapSelection: (prefix, suffix = prefix) => {
        const view = viewRef.current;
        if (!view) return;
        const { from, to } = view.state.selection.main;
        const selected = view.state.sliceDoc(from, to);
        const wrapped = `${prefix}${selected}${suffix}`;
        view.dispatch({
          changes: { from, to, insert: wrapped },
          selection: {
            anchor: from + prefix.length,
            head: from + prefix.length + selected.length,
          },
        });
        view.focus();
      },
      openSearch: () => {
        const view = viewRef.current;
        if (!view) return;
        openSearchPanel(view);
      },
      scrollElement: () => viewRef.current?.scrollDOM,
    }),
    [],
  );

  const mask = !panel ? getScrollMask(edges) : undefined;

  return (
    <div className="relative h-full min-w-0">
      {!panel && edges.up && (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 top-1 z-10 flex justify-center",
            "text-muted-foreground/75",
          )}
        >
          <ChevronUp className={cn("size-4", !reducedMotion && "animate-scroll-hint-up")} />
        </div>
      )}
      <div
        ref={hostRef}
        className={cn("h-full min-w-0 text-sm", panel && "bg-muted/30")}
        style={{
          fontFamily: "'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace",
          ...(mask ? { maskImage: mask, WebkitMaskImage: mask } : {}),
        }}
        onKeyDownCapture={(event) => {
          const view = viewRef.current;
          if (!onEscape || event.key !== "Escape" || event.nativeEvent.isComposing
            || event.defaultPrevented || (view && searchPanelOpen(view.state))) return;
          event.preventDefault();
          event.stopPropagation();
          onEscape();
        }}
      />
      {!panel && edges.down && (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-1 z-10 flex justify-center",
            "text-muted-foreground/75",
          )}
        >
          <ChevronDown className={cn("size-4", !reducedMotion && "animate-scroll-hint-down")} />
        </div>
      )}
    </div>
  );
});
