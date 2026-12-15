"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { parseJsonCommand } from "@/lib/json/commands";
import { WEB_ACTIONS } from "../toolbar";
import { useJsonActions, useJsonShortcuts, isJsonToolTarget } from "./use-json-actions";
import { useJsonTerminal } from "./json-terminal-context";
import type { JsonTerminalFrameVariant } from "./json-terminal-frame";

type Chip = {
  label: string;
  command: string;
  /** F-key rendered as a keycap at lg+; the label is always visible. */
  key?: string;
};

/**
 * Every toolbar action plus panes and help, as one tap each. Keycaps appear
 * at lg+ only (DECISION #5: keycap+label, never F-number-only; no F5/F6/F7).
 */
const CHIPS: readonly Chip[] = [
  { label: "fmt", command: "fmt", key: "F1" },
  { label: "min", command: "min", key: "F2" },
  { label: "validate", command: "validate", key: "F3" },
  { label: "tree", command: "tree", key: "F4" },
  { label: "gen ts", command: "gen ts", key: "F8" },
  { label: "conv yaml", command: "conv yaml", key: "F9" },
  { label: "conv md", command: "conv md" },
  { label: "repair", command: "repair" },
  { label: "sort", command: "sort" },
  { label: "copy", command: "copy" },
  { label: "download", command: "download" },
  { label: "upload", command: "upload" },
  { label: "panes", command: "panes" },
  { label: "help", command: "help" },
];

const PAGE_LABELS: Readonly<Record<string, string>> = {
  validate: "Validate",
  tree: "Show Tree",
  "gen ts": "Generate TypeScript",
  "conv yaml": "Convert to YAML",
  "conv md": "Convert to Markdown",
  repair: "Repair",
  panes: "Tree pane",
  help: "Help",
};

/** F-keys at lg+ run the exact command strings the chips run. */
const FKEY_COMMANDS: Readonly<Record<string, string>> = {
  F1: "fmt",
  F2: "min",
  F3: "validate",
  F4: "tree",
  F8: "gen ts",
  F9: "conv yaml",
};

const HISTORY_LIMIT = 50;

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

/**
 * B's command line inside the terminal frame, at every size: a bounded
 * response block (help, grammar errors, the clear warning), a wrapping chip
 * row and the `$` prompt with arrow-key history. While the input holds a
 * draft or the response block is open, the bar carries
 * data-json-command-open so PanelFrame's capture-phase Escape lets ours
 * clear first (two-press rule: clear, then close the panel).
 */
export function JsonCommandBar({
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
  const { panesOpen } = useJsonTerminal();
  useJsonShortcuts(actions);

  const [value, setValue] = useState("");
  const [response, setResponse] = useState<string | null>(null);
  const [history, setHistory] = useState<readonly string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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
      setResponse(actions.runCommand(trimmed));
    },
    [actions],
  );

  useEffect(() => {
    if (!isLg) return;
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
  }, [isLg, run]);

  // First Escape clears the cluster from anywhere (chip focus included) so
  // PanelFrame's capture listener sees it gone on the next press — the
  // two-press rule holds even when the prompt never had focus. Skipped while
  // a Radix overlay is open: that Escape belongs to the overlay.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (value === "" && response === null) return;
      if (
        document.querySelector(
          "[data-radix-popper-content-wrapper] [data-state='open'], [role='dialog'][data-state='open'], [role='alertdialog'][data-state='open']",
        ) !== null
      ) {
        return;
      }
      setValue("");
      setResponse(null);
      setHistoryIndex(null);
      setDraft("");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [value, response]);

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      run(value);
      return;
    }
    if (event.key === "Escape") {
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

  const open = value.trim() !== "" || response !== null;
  const panel = variant === "panel";
  const chips = CHIPS.filter((chip) =>
    (!panesUnavailable || chip.command !== "panes") &&
    (panel || !WEB_ACTIONS.some((action) => action.command === chip.command)),
  );

  return (
    <form
      id="json-commands"
      aria-label="JSON commands"
      onSubmit={(event) => {
        event.preventDefault();
        const { submitter } = event.nativeEvent as SubmitEvent;
        run(submitter instanceof HTMLButtonElement ? submitter.value : value);
      }}
      data-testid="json-command-bar"
      data-json-command-open={open || undefined}
      className="flex flex-col gap-2"
    >
      {response !== null && (
        <div
          aria-label="Command response"
          className={cn(
            "overflow-y-auto whitespace-pre-wrap rounded-md border border-border",
            "bg-muted/50 px-3 py-2 font-mono text-xs text-foreground",
            variant === "panel" ? "max-h-[min(16dvh,10rem)]" : "max-h-40",
          )}
        >
          {response}
        </div>
      )}
      <div
        data-testid="json-command-chips"
        role="group"
        aria-label="Quick commands"
        className={cn(
          "flex flex-wrap gap-1.5",
          panel && "max-h-[94px] overflow-y-auto [@media(min-height:800px)]:max-h-36",
        )}
      >
        {chips.map((chip) => (
          <Button
            key={chip.label}
            type="button"
            size="sm"
            variant="outline"
            onClick={() => run(chip.command)}
            aria-keyshortcuts={isLg && chip.key !== undefined ? chip.key : undefined}
            aria-expanded={chip.command === "panes" ? panesOpen : undefined}
            aria-pressed={chip.command === "panes" ? panesOpen : undefined}
            aria-controls={chip.command === "panes" ? "json-tree-pane" : undefined}
            className={cn(
              "min-h-touch min-w-touch gap-1.5 px-2",
              panel ? "rounded font-mono !text-xs" : "text-sm",
              chip.command === "panes" && panesOpen && "border-primary bg-primary/10 text-primary",
            )}
          >
            {chip.key !== undefined && (
              <span
                aria-hidden
                className="hidden rounded border border-border bg-background px-1 py-0.5 text-[10px] leading-none lg:inline-flex"
              >
                {chip.key}
              </span>
            )}
            <span>{panel ? chip.label : PAGE_LABELS[chip.command]}</span>
          </Button>
        ))}
      </div>
      <div className="flex items-center gap-2 font-mono text-xs">
        <span aria-hidden className="text-muted-foreground">
          $
        </span>
        <input
          ref={inputRef}
          id="json-command-input"
          data-testid="json-command-input"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={onInputKeyDown}
          aria-label="JSON command line"
          placeholder={panel ? "fmt, sort, gen ts · ? for help" : "JSON command · ? for help"}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          className="min-h-touch w-full min-w-0 rounded-sm bg-transparent px-1 text-xs text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring"
        />
      </div>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json,text/plain"
        className="hidden"
        onChange={onFileChange}
      />
    </form>
  );
}
