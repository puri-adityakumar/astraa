"use client";

import { useEffect, useRef } from "react";
import { SquareTerminal } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ViewPicker, ViewTabs } from "./view-tabs";
import { CompactToolbar, Toolbar } from "./toolbar";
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
import { JsonCommandBar, useJsonCommandLine } from "./terminal/json-command-bar";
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
    className="sr-only hidden focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-20 focus:rounded-sm focus:border focus:bg-muted focus:px-3 focus:py-2 focus:font-mono focus:text-xs focus:text-foreground lg:block"
  >
    Skip to command line
  </a>
);

function FrameShell({ variant }: { variant: JsonEditorVariant }) {
  const view = useJsonEditor((s) => s.view);
  const { panesOpen } = useJsonTerminal();
  const panel = variant === "panel";
  const line = useJsonCommandLine({ variant, hasSide: view !== "tree" });
  const commandBar = <JsonCommandBar variant={variant} line={line} />;

  return (
    <JsonTerminalFrame
      variant={variant}
      main={
        <div
          className={cn(
            "flex min-h-0 min-w-0 flex-1 flex-col gap-2 lg:gap-4",
            panel && "max-lg:[@media(orientation:landscape)_and_(max-height:480px)]:flex-row",
          )}
        >
          <div
            className={cn(
              "flex items-center gap-1 lg:gap-3",
              panel && [
                "max-lg:[@media(orientation:landscape)_and_(max-height:480px)]:shrink-0",
                "max-lg:[@media(orientation:landscape)_and_(max-height:480px)]:flex-col",
                "max-lg:[@media(orientation:landscape)_and_(max-height:480px)]:items-stretch",
              ],
            )}
          >
            <ViewPicker panel={panel} />
            <ViewTabs panel={panel} />
            {panel ? (
              <Button
                type="button"
                variant="outline"
                aria-haspopup="dialog"
                className="ml-auto min-h-touch px-3 font-mono text-sm"
                onClick={(event) => line.openDialog(event.currentTarget)}
              >
                <SquareTerminal aria-hidden />
                Commands
              </Button>
            ) : (
              <CompactToolbar
                run={line.run}
                openCommands={line.openDialog}
                showPanes={!line.panesUnavailable}
                textView={view === "text"}
              />
            )}
          </div>
          {!panel && <Toolbar run={line.run} />}
          <JsonPanes
            view={view}
            variant={variant}
            desktop={line.isLg}
            panesOpen={panesOpen}
            content={{
              text: <TextView panel={panel} />,
              ...(view === "tree" ? { tree: <TreeView /> } : {}),
              ...(view === "convert" ? { convert: <ConvertView /> } : {}),
              ...(view === "generate" ? { generate: <GenerateView /> } : {}),
            }}
            {...(!panel ? { command: commandBar } : {})}
            {...(view !== "tree" ? { side: <TreeView /> } : {})}
          />
          {panel && commandBar}
        </div>
      }
      status={<StatusBar />}
    />
  );
}

export function JsonEditorClient({ variant = "page" }: JsonEditorClientProps) {
  const draftReady = useJsonEditor((s) => s.draftReady);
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
    if (!draftReady) return;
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
  }, [draftReady, text, setParseResult]);

  if (variant === "panel") {
    return (
      <div data-json-tool className="w-full">
        <JsonTerminalProvider>
          <FrameShell variant={variant} />
        </JsonTerminalProvider>
        <DropzoneOverlay />
      </div>
    );
  }

  return (
    <div data-json-tool className={cn(
      "container max-w-[1400px] space-y-4 px-4 pb-12 pt-[3.75rem] max-[374px]:px-0 sm:px-6",
      "lg:space-y-8 lg:pt-16",
      "max-lg:[@media(orientation:landscape)_and_(max-height:480px)]:pt-12",
    )}>
      {skipToCommand}
      <div className={cn(
        "space-y-2 text-center sm:text-left lg:space-y-4",
        "max-lg:[@media(orientation:landscape)_and_(max-height:480px)]:flex",
        "max-lg:[@media(orientation:landscape)_and_(max-height:480px)]:items-center",
        "max-lg:[@media(orientation:landscape)_and_(max-height:480px)]:gap-3",
        "max-lg:[@media(orientation:landscape)_and_(max-height:480px)]:space-y-0",
      )}>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          JSON Editor
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground lg:text-lg">
          Paste JSON or drop a file up to 50 MB.
          <span className="hidden lg:inline">
            {" "}Edit in Text or Tree, convert to YAML, CSV or Markdown, or generate types and schemas.
          </span>
        </p>
        <p className={cn(
          "text-xs text-muted-foreground",
          "max-lg:[@media(orientation:landscape)_and_(max-height:480px)]:sr-only",
        )}>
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
