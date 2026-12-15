"use client";

import { useEffect, useRef } from "react";
import { ViewTabs } from "./view-tabs";
import { Toolbar } from "./toolbar";
import { StatusBar } from "./status-bar";
import { TextView } from "./text-view";
import { TreeView } from "./tree-view";
import { ConvertView } from "./convert-view";
import { GenerateView } from "./generate-view";
import { DropzoneOverlay } from "./dropzone-overlay";
import {
  JsonTerminalProvider,
  useJsonTerminal,
} from "./terminal/json-terminal-context";
import { JsonTerminalFrame } from "./terminal/json-terminal-frame";
import { JsonPanes } from "./terminal/json-panes";
import { JsonCommandBar } from "./terminal/json-command-bar";
import { useJsonEditor } from "@/lib/stores/json-editor";
import { useToolSettings } from "@/lib/stores/tool-settings";
import { createParseClient, type ParseClient } from "@/lib/json/parse-client";
import { parseJson } from "@/lib/json/numbers";
import { logError } from "@/lib/error-handler";

type JsonEditorVariant = "page" | "panel";

interface JsonEditorClientProps {
  /** "panel" drops the page container and heading for terminal panels. */
  variant?: JsonEditorVariant;
}

const skipToCommand = (
  <a
    href="#json-command-input"
    className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-20 focus:rounded-sm focus:border focus:bg-muted focus:px-3 focus:py-2 focus:font-mono focus:text-xs focus:text-foreground"
  >
    Skip to command line
  </a>
);

/**
 * The framed tool: panes (active view + tree side), command cluster and
 * status line inside JsonTerminalFrame. Mounted inside JsonTerminalProvider.
 */
function FrameShell({ variant }: { variant: JsonEditorVariant }) {
  const view = useJsonEditor((s) => s.view);
  const { panesOpen } = useJsonTerminal();

  const activeView =
    view === "text" ? (
      <TextView />
    ) : view === "tree" ? (
      <TreeView />
    ) : view === "convert" ? (
      <ConvertView />
    ) : (
      <GenerateView />
    );
  // Exactly one TreeView stays mounted: while its tab is active it IS the
  // main pane, otherwise it lives in the side pane (md panes / lg split).
  const side = view === "tree" ? null : <TreeView />;
  // One command bar instance, routed by variant: the panel pins it in the
  // frame's sticky bottom cluster; the page renders it through JsonPanes so
  // the lg split can pin it at the bottom of the right column (DECISION #2)
  // while below lg it flows at the frame's bottom edge.
  const commandBar = <JsonCommandBar variant={variant} hasSide={side !== null} />;

  return (
    <JsonTerminalFrame
      variant={variant}
      main={
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ViewTabs panel={variant === "panel"} />
            {variant === "panel" && (
              <span className="hidden font-mono text-xs text-muted-foreground xl:block">
                Inline: <code>/json minify [1, 2]</code>
              </span>
            )}
          </div>
          {variant === "page" && <Toolbar />}
          <JsonPanes
            view={view}
            variant={variant}
            panesOpen={panesOpen}
            main={activeView}
            {...(variant === "page" ? { command: commandBar } : {})}
            {...(side ? { side } : {})}
          />
        </div>
      }
      {...(variant === "panel" ? { command: commandBar } : {})}
      status={<StatusBar />}
    />
  );
}

export function JsonEditorClient({ variant = "page" }: JsonEditorClientProps) {
  const text = useJsonEditor((s) => s.text);
  const setParseResult = useJsonEditor((s) => s.setParseResult);
  const updateToolUsage = useToolSettings((s) => s.updateToolUsage);
  const clientRef = useRef<ParseClient | null>(null);
  const debounceRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    updateToolUsage("/tools/json");
  }, [updateToolUsage]);

  useEffect(() => {
    try {
      const worker = new Worker(
        new URL("@/lib/json/parse-worker.ts", import.meta.url),
        { type: "module" },
      );
      clientRef.current = createParseClient(worker);
    } catch (e) {
      logError(e, { context: "json-editor/worker-init" });
    }
    return () => {
      clientRef.current?.destroy();
      clientRef.current = null;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const isCurrent = () => !cancelled && useJsonEditor.getState().text === text;
    window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(async () => {
      try {
        if (clientRef.current) {
          const result = await clientRef.current.parse(text);
          if (result && isCurrent()) setParseResult(result.value, result.diagnostics);
        } else {
          const value = text.trim() === "" ? null : parseJson(text);
          if (isCurrent()) setParseResult(value, []);
        }
      } catch (e) {
        if (isCurrent()) {
          setParseResult(null, [
            {
              severity: "error",
              message: e instanceof Error ? e.message : String(e),
            },
          ]);
        }
      }
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(debounceRef.current);
    };
  }, [text, setParseResult]);

  if (variant === "panel") {
    return (
      <div data-json-tool className="w-full">
        {skipToCommand}
        <JsonTerminalProvider>
          <FrameShell variant={variant} />
        </JsonTerminalProvider>
        <DropzoneOverlay />
      </div>
    );
  }

  return (
    <div
      data-json-tool
      className="container max-w-[1400px] space-y-8 px-4 pb-12 pt-16 sm:px-6"
    >
      {skipToCommand}
      <div className="space-y-4 text-center sm:text-left">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          JSON Editor
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">
          Paste JSON or drop a file up to 50 MB. Edit in Text or Tree, convert to YAML,
          CSV or Markdown, or generate types and schemas.
        </p>
        <p className="text-xs text-muted-foreground">
          All processing happens locally in your browser
        </p>
      </div>

      <JsonTerminalProvider>
        <FrameShell variant={variant} />
      </JsonTerminalProvider>

      <DropzoneOverlay />
    </div>
  );
}
