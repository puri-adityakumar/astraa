"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { JSON_COMMANDS, parseJsonCommand } from "@/lib/json/commands";
import { useJsonActions, useJsonShortcuts, isJsonToolTarget } from "./use-json-actions";
import { useJsonTerminal } from "./json-terminal-context";
import type { JsonTerminalFrameVariant } from "./json-terminal-frame";

const DESKTOP_ACTIONS: readonly { label: string; command: string; key?: string }[] = [
  { label: "Validate", command: "validate", key: "F3" },
  { label: "Show Tree", command: "tree", key: "F4" },
  { label: "Generate TypeScript", command: "gen ts", key: "F8" },
  { label: "Convert to YAML", command: "conv yaml", key: "F9" },
  { label: "Convert to Markdown", command: "conv md" },
  { label: "Repair", command: "repair" },
  { label: "Tree pane", command: "panes" },
  { label: "Help", command: "help" },
];

const FKEY_COMMANDS: Readonly<Record<string, string>> = {
  F1: "fmt",
  F2: "min",
  F3: "validate",
  F4: "tree",
  F8: "gen ts",
  F9: "conv yaml",
};

const HISTORY_LIMIT = 50;

type Response = { kind: "help" } | { kind: "message"; text: string };

function useMinWidth(width: number): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const query = window.matchMedia(`(min-width: ${width}px)`);
    const update = () => setMatches(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [width]);
  return matches;
}

export function useJsonCommandLine({
  variant,
  hasSide,
}: {
  variant: JsonTerminalFrameVariant;
  hasSide: boolean;
}) {
  const isMd = useMinWidth(768);
  const isLg = useMinWidth(1024);
  const panesUnavailable = !hasSide
    ? "Tree is the main view. Switch to another view to use a side pane."
    : !isMd
      ? "This screen shows one view at a time. Use tree to see the document."
      : isLg && variant === "page"
        ? "The tree pane is always visible in the desktop split."
        : null;
  const actions = useJsonActions(panesUnavailable);
  useJsonShortcuts(actions);

  const [value, setValue] = useState("");
  const [response, setResponse] = useState<Response | null>(null);
  const [history, setHistory] = useState<readonly string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const dialogTrigger = useRef<HTMLElement>(null);
  const openDialog = (trigger: HTMLElement) => {
    dialogTrigger.current = trigger;
    setDialogOpen(true);
  };
  const restoreFocus = () => {
    const trigger = dialogTrigger.current;
    dialogTrigger.current = null;
    if (trigger?.getClientRects().length) {
      trigger.focus({ preventScroll: true });
    } else {
      document.getElementById("json-command-input")?.focus();
    }
  };

  const run = useCallback(
    (input: string) => {
      const trimmed = input.trim();
      if (trimmed === "") return;
      setHistory((previous) => {
        if (previous[previous.length - 1] === trimmed) return previous;
        return [...previous, trimmed].slice(-HISTORY_LIMIT);
      });
      setHistoryIndex(null);
      setDraft("");
      setValue("");
      const parsed = parseJsonCommand(trimmed);
      if (parsed.kind === "ok" && parsed.command.name === "upload") {
        setResponse(null);
        fileInput.current?.click();
        return;
      }
      if (parsed.kind === "ok" && parsed.command.name === "help") {
        setResponse({ kind: "help" });
        return;
      }
      const text = actions.runCommand(trimmed);
      setResponse(text === null ? null : { kind: "message", text });
    },
    [actions],
  );

  useEffect(() => {
    if (!isLg && variant === "page") return;
    const onKey = (event: KeyboardEvent) => {
      const command = FKEY_COMMANDS[event.key];
      if (!command) return;
      if (event.repeat) return;
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const target = event.target;
      if (!isJsonToolTarget(target)) return;
      if (
        target instanceof Element &&
        (target.closest("input, textarea, select, .cm-content") !== null ||
          (target instanceof HTMLElement && target.isContentEditable))
      ) {
        return;
      }
      event.preventDefault();
      run(command);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isLg, run, variant]);

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>, desktop = false) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter" && desktop) {
      event.preventDefault();
      run(value);
      return;
    }
    if (event.key === "Escape" && desktop) {
      setValue("");
      setResponse(null);
      setHistoryIndex(null);
      setDraft("");
      return;
    }
    if (event.key === "ArrowUp") {
      if (history.length === 0) return;
      event.preventDefault();
      const next = historyIndex === null ? history.length - 1 : Math.max(0, historyIndex - 1);
      if (historyIndex === null) setDraft(value);
      setHistoryIndex(next);
      setValue(history[next] ?? "");
      return;
    }
    if (event.key === "ArrowDown") {
      if (historyIndex === null) return;
      event.preventDefault();
      const next = historyIndex + 1;
      if (next >= history.length) {
        setHistoryIndex(null);
        setValue(draft);
        return;
      }
      setHistoryIndex(next);
      setValue(history[next] ?? "");
    }
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) actions.upload(file);
    event.target.value = "";
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { submitter } = event.nativeEvent as SubmitEvent;
    run(submitter instanceof HTMLButtonElement && submitter.value ? submitter.value : value);
  };

  return {
    run, value, setValue, response, fileInput, onFileChange, onInputKeyDown, onSubmit,
    dialogOpen, setDialogOpen, openDialog, restoreFocus, isLg, panesUnavailable,
    showHelp: () => setResponse({ kind: "help" }),
  };
}

export function JsonCommandBar({
  variant,
  line,
}: {
  variant: JsonTerminalFrameVariant;
  line: ReturnType<typeof useJsonCommandLine>;
}) {
  const { panesOpen, lastMessage } = useJsonTerminal();
  const {
    run, value, setValue, response, fileInput, onFileChange, onInputKeyDown, onSubmit,
    dialogOpen, setDialogOpen, restoreFocus, isLg, panesUnavailable, showHelp,
  } = line;
  const dialogInput = useRef<HTMLInputElement>(null);
  const panel = variant === "panel";
  const desktopActions = DESKTOP_ACTIONS.filter(({ command }) =>
    !panesUnavailable || command !== "panes");
  const input = {
    "data-testid": "json-command-input",
    "aria-label": "JSON command line",
    value,
    onChange: (event: ChangeEvent<HTMLInputElement>) => setValue(event.target.value),
    onKeyDown: (event: ReactKeyboardEvent<HTMLInputElement>) => onInputKeyDown(event),
    spellCheck: false,
    autoComplete: "off",
    autoCapitalize: "off",
    enterKeyHint: "go" as const,
  };

  return (
    <>
      {!panel && (
        <form
          id="json-commands"
          aria-label="JSON commands"
          onSubmit={onSubmit}
          data-testid="json-command-bar"
          className="flex flex-col gap-2"
        >
          {response !== null && (
            <CommandResponse className="max-h-40" response={response} fkeys={isLg} />
          )}
          <div
            data-testid="json-command-chips"
            role="group"
            aria-label="Quick commands"
            className="flex flex-wrap gap-1.5"
          >
            {desktopActions.map((chip) => (
              <Button
                key={chip.label}
                type="button"
                size="sm"
                variant="outline"
                onClick={() => run(chip.command)}
                aria-keyshortcuts={isLg ? chip.key : undefined}
                aria-expanded={chip.command === "panes" ? panesOpen : undefined}
                aria-pressed={chip.command === "panes" ? panesOpen : undefined}
                aria-controls={chip.command === "panes" ? "json-tree-pane" : undefined}
                className={cn(
                  "min-h-touch min-w-touch gap-1.5 px-2 text-sm",
                  chip.command === "panes" && panesOpen &&
                    "border-primary bg-primary/10 text-primary",
                )}
              >
                {chip.key && (
                  <kbd aria-hidden className="rounded border px-1 text-xs">{chip.key}</kbd>
                )}
                {chip.label}
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-2 font-mono text-xs">
            <span aria-hidden className="text-muted-foreground">$</span>
            <input
              {...input}
              onKeyDown={(event) => onInputKeyDown(event, true)}
              id="json-command-input"
              placeholder="JSON command · ? for help"
              className={cn(
                "min-h-touch w-full min-w-0 rounded-sm bg-transparent px-1 text-xs",
                "outline-none placeholder:text-muted-foreground focus-visible:ring-1",
                "focus-visible:ring-ring",
              )}
            />
          </div>
        </form>
      )}
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json,text/plain"
        className="hidden"
        onChange={onFileChange}
      />
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className={cn(
            "max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] gap-3 overflow-y-auto",
            "rounded-lg px-4 pb-4 pt-5 text-foreground sm:px-5",
            "[&>button:last-child]:right-2 [&>button:last-child]:top-2",
            "[&>button:last-child]:grid [&>button:last-child]:size-11",
            "[&>button:last-child]:place-items-center",
            "motion-reduce:animate-none",
            panel && "font-mono",
          )}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            dialogInput.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            restoreFocus();
          }}
        >
          <DialogTitle className="pr-11">JSON commands</DialogTitle>
          <DialogDescription>
            {panel ? "Commands act on this document, not the terminal scrollback." :
              "Run a command on the open document."}
          </DialogDescription>
          <form onSubmit={onSubmit} className="flex flex-wrap items-center gap-2 font-mono">
            <div
              className={cn(
                "flex min-w-0 flex-1 items-center gap-2 rounded-md border px-2",
                "focus-within:ring-1 focus-within:ring-ring",
              )}
            >
              <span aria-hidden className="text-primary">$</span>
              <input
                {...input}
                ref={dialogInput}
                placeholder="fmt, copy, gen ts…"
                className={cn(
                  "min-h-touch w-full min-w-0 bg-transparent text-base",
                  "placeholder:text-muted-foreground focus-visible:outline-none sm:text-sm",
                )}
              />
            </div>
            <Button type="submit" className="min-h-touch px-3">Run</Button>
            <Button
              type="button"
              variant="ghost"
              className="min-h-touch px-2 text-muted-foreground"
              onClick={showHelp}
            >
              Help
            </Button>
          </form>
          {response !== null ? (
            <CommandResponse
              className="max-h-[min(48dvh,20rem)]"
              response={response}
              fkeys={panel || isLg}
            />
          ) : (
            <p role="status" className="break-words font-mono text-xs text-muted-foreground">
              {lastMessage}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function CommandResponse({
  response, className, fkeys,
}: {
  response: Response;
  className: string;
  fkeys: boolean;
}) {
  return (
    <div
      role="region"
      aria-label="Command response"
      aria-live="polite"
      tabIndex={0}
      className={cn(
        "overflow-y-auto whitespace-pre-wrap break-words rounded-md border border-border",
        "bg-muted/50 px-3 py-2 font-mono text-xs text-foreground",
        className,
      )}
    >
      {response.kind === "message" ? response.text : (
        <>
          <dl className="grid grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-x-3 gap-y-1.5">
            {JSON_COMMANDS.map(({ name, usage, summary }) => (
              <div key={name} className="contents">
                <dt className="break-words text-primary">{usage}</dt>
                <dd>{summary}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-3 space-y-1 border-t pt-2 text-muted-foreground">
            <p>↑ / ↓ recall commands. Ctrl/⌘ + S / M / K: format / minify / sort.</p>
            {fkeys && <p>F1 / F2 / F3 / F4 / F8 / F9: fmt / min / validate / tree / gen ts / conv yaml.</p>}
          </div>
        </>
      )}
    </div>
  );
}
