"use client";

import { useEffect, useRef } from "react";
import { SquareTerminal } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ToolWorkspaceHeading } from "@/components/ui/tool-workspace-heading";
import { ViewPicker, ViewTabs } from "./view-tabs";
import { Toolbar } from "./toolbar";
import { StatusBar } from "./status-bar";
import { TextView } from "./text-view";
import { TreeView } from "./tree-view";
import { ConvertView } from "./convert-view";
import { GenerateView } from "./generate-view";
import { CompareView } from "./compare-view";
import { DropzoneOverlay } from "./dropzone-overlay";
import {
  JsonTerminalProvider,
  useJsonTerminal,
} from "./terminal/json-terminal-context";
import { JsonTerminalFrame } from "./terminal/json-terminal-frame";
import { JsonPanes } from "./terminal/json-panes";
import { JsonCommandBar, useJsonCommandLine } from "./terminal/json-command-bar";
import { documentState, useJsonEditor } from "@/lib/stores/json-editor";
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
  const panel = variant === "panel";
  const invalid = useJsonEditor((s) => !panel && documentState(s) === "invalid");
  const { panesOpen } = useJsonTerminal();
  const hasSide = view !== "tree" && view !== "compare";
  const line = useJsonCommandLine({ variant, hasSide });
  const commandBar = <JsonCommandBar variant={variant} line={line} />;

  return (
    <JsonTerminalFrame
      variant={variant}
      toolbar={!panel && (
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <ViewPicker panel={false} />
          <ViewTabs panel={false} />
          <Toolbar
            run={line.run}
            openCommands={line.openDialog}
            showPanes={!line.panesUnavailable}
            panesOpen={panesOpen}
            textView={view === "text"}
            comparing={view === "compare"}
            invalid={invalid}
            desktop={line.isLg}
          />
        </div>
      )}
      main={
        <div
          className={cn(
            "flex min-h-0 min-w-0 flex-1 flex-col",
            panel && [
              "gap-2 lg:gap-4",
              "max-lg:[@media(orientation:landscape)_and_(max-height:480px)]:flex-row",
            ],
          )}
        >
          {panel && (
            <div
              className={cn(
                "flex items-center gap-1 lg:gap-3",
                "max-lg:[@media(orientation:landscape)_and_(max-height:480px)]:shrink-0",
                "max-lg:[@media(orientation:landscape)_and_(max-height:480px)]:flex-col",
                "max-lg:[@media(orientation:landscape)_and_(max-height:480px)]:items-stretch",
              )}
            >
              <ViewPicker panel />
              <ViewTabs panel />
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
            </div>
          )}
          <JsonPanes
            view={view}
            variant={variant}
            tabsVisible={panel ? line.isLg : line.isMd}
            panesOpen={panesOpen}
            content={{
              text: <TextView panel={panel} />,
              ...(view === "tree" ? {
                tree: panel ? <TreeView /> : (
                  <TreeView className="h-[var(--json-document-height)] min-h-0 max-h-none" />
                ),
              } : {}),
              ...(view === "convert" ? { convert: <ConvertView panel={panel} /> } : {}),
              ...(view === "generate" ? { generate: <GenerateView panel={panel} /> } : {}),
              ...(view === "compare" ? { compare: <CompareView /> } : {}),
            }}
            {...(!panel && view !== "compare" ? { command: commandBar } : {})}
            {...(hasSide ? {
              side: panel ? <TreeView /> : (
                <TreeView className="min-h-0 flex-1 rounded-none border-0" />
              ),
            } : {})}
          />
          {(panel || view === "compare") && commandBar}
        </div>
      }
      status={<StatusBar />}
    />
  );
}

function DocumentParser() {
  const draftReady = useJsonEditor((s) => s.draftReady);
  const text = useJsonEditor((s) => s.text);
  const setParseResult = useJsonEditor((s) => s.setParseResult);
  const clientRef = useRef<ParseClient | null>(null);
  const debounceRef = useRef<number | undefined>(undefined);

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

  return null;
}

export function JsonEditorClient({ variant = "page" }: JsonEditorClientProps) {
  const updateToolUsage = useToolSettings((s) => s.updateToolUsage);

  useEffect(() => {
    updateToolUsage("/tools/json");
  }, [updateToolUsage]);

  if (variant === "panel") {
    return (
      <div data-json-tool className="w-full">
        <DocumentParser />
        <JsonTerminalProvider>
          <FrameShell variant={variant} />
        </JsonTerminalProvider>
        <DropzoneOverlay />
      </div>
    );
  }

  return (
    <div data-json-tool className={cn(
      "relative mx-auto max-w-7xl space-y-3 pb-4 pt-[4.75rem] sm:space-y-5 lg:pt-20",
      "[@media(orientation:landscape)_and_(max-height:480px)]:space-y-2",
      "max-lg:[@media(orientation:landscape)_and_(max-height:480px)]:pt-12",
    )}>
      <DocumentParser />
      <ToolWorkspaceHeading title="JSON Editor">Edit and transform JSON.</ToolWorkspaceHeading>
      {skipToCommand}

      <JsonTerminalProvider>
        <FrameShell variant={variant} />
      </JsonTerminalProvider>

      <DropzoneOverlay />
    </div>
  );
}
