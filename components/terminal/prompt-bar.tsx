"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import {
  initialHistoryNav,
  recallNext,
  recallPrevious,
  type HistoryNav,
} from "@/lib/terminal/history";
import { parseInput, rejectsSqlInsertion } from "@/lib/terminal/parse";
import { promptSuggestions, resolveCommand } from "@/lib/terminal/registry";
import { TERMINAL_SHORTCUTS } from "@/lib/terminal/shortcuts";
import { cn } from "@/lib/utils";
import { TERM_COLUMN } from "./column";

interface PromptBarProps {
  children: ReactNode;
  history: readonly string[];
  onEscape?: (() => void) | undefined;
  /** Runs a submitted input line through the command registry. */
  onSubmit: (input: string) => void;
  /**
   * Focus the input when it becomes true — on mount (home loads) and every
   * time a panel closes. Panels focus themselves while open.
   */
  autoFocus?: boolean;
}

function rejectsMultiline(input: HTMLInputElement, text: string, drop = false): boolean {
  return rejectsSqlInsertion(
    input.value, input.selectionStart ?? 0, input.selectionEnd ?? 0, text, drop,
  );
}

/**
 * The interactive prompt: single-line input with in-memory history recall
 * (ArrowUp/ArrowDown), a filtered suggestion list opened by typing "/",
 * Tab completion of the command name, Enter to run, Esc to dismiss the
 * list, and empty-input no-op. State is component-local — nothing here
 * persists across reloads.
 */
export function PromptBar({
  children, onSubmit, onEscape, history, autoFocus = true,
}: PromptBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [nav, setNav] = useState<HistoryNav>(initialHistoryNav);
  const [listDismissed, setListDismissed] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [insertionNotice, setInsertionNotice] = useState("");
  const [atEnd, setAtEnd] = useState(true);
  const [composing, setComposing] = useState(false);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    const handleBeforeInput = (event: InputEvent) => {
      if (!event.cancelable || !event.data || !rejectsMultiline(input, event.data)) return;
      event.preventDefault();
      setInsertionNotice("Multiline SQL was not inserted. Use /sql --open for the editor.");
    };
    input.addEventListener("beforeinput", handleBeforeInput);
    return () => input.removeEventListener("beforeinput", handleBeforeInput);
  }, []);

  // Keep the highlighted suggestion visible inside a long list.
  useEffect(() => {
    if (activeIndex < 0) return;
    document
      .getElementById(`term-suggestion-${activeIndex}`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const suggestions = useMemo(() => promptSuggestions(value), [value]);
  const parsed = parseInput(value);
  const command = parsed.kind === "command" ? resolveCommand(parsed.name) : undefined;
  const listOpen = !listDismissed && !composing && suggestions.length > 0;
  const shortcutsOpen = value === "?" && !listDismissed;
  const candidate = listOpen ? suggestions[Math.max(0, activeIndex)] : undefined;
  const completion = candidate?.input !== value.trimStart() ? candidate : undefined;
  const suffix = atEnd && /^\/[a-z]+$/i.test(value) &&
    completion?.input.startsWith(value.toLowerCase())
    ? completion.input.slice(value.length)
    : "";

  const acceptSuggestion = (input: string) => {
    setInsertionNotice("");
    setValue(input);
    setListDismissed(true);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const submit = () => {
    if (listOpen && activeIndex >= 0) {
      const selected = suggestions[activeIndex];
      if (selected) acceptSuggestion(selected.input);
      return;
    }
    if (parsed.kind === "empty" || (parsed.kind === "text" && parsed.text === "?")) return;
    onSubmit(parsed.kind === "command" ? parsed.raw : parsed.text);
    setInsertionNotice("");
    setValue("");
    setNav(initialHistoryNav);
    setListDismissed(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (["Escape", "ArrowUp", "ArrowDown"].includes(event.key)) setInsertionNotice("");
    if (shortcutsOpen && (event.key === "Escape" || event.key === "Backspace")) {
      event.preventDefault();
      setValue("");
      return;
    }
    if (shortcutsOpen && (event.key === "PageUp" || event.key === "PageDown")) {
      event.preventDefault();
      const popup = document.getElementById("term-suggestions");
      if (popup) popup.scrollBy(0, popup.clientHeight * (event.key === "PageUp" ? -1 : 1));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      submit();
      return;
    }
    if (event.key === "Tab") {
      if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      if (!completion) return;
      event.preventDefault();
      acceptSuggestion(completion.input);
      return;
    }
    if (event.key === "Escape") {
      if (listOpen) {
        event.preventDefault();
        setListDismissed(true);
        setActiveIndex(-1);
      } else if (value === "" && onEscape) {
        event.preventDefault();
        onEscape();
      }
      return;
    }
    if (event.key === "ArrowUp") {
      if (listOpen && activeIndex > 0) {
        event.preventDefault();
        setActiveIndex(activeIndex - 1);
        return;
      }
      if (listOpen) {
        // Leaving the list: from here the arrows walk the history.
        setListDismissed(true);
      }
      const next = recallPrevious(nav, history, value);
      if (next !== nav) {
        event.preventDefault();
        setListDismissed(true);
        setNav(next);
        if (next.index !== null) setValue(history[next.index] ?? "");
      }
      return;
    }
    if (event.key === "ArrowDown") {
      if (listOpen && activeIndex < suggestions.length - 1) {
        event.preventDefault();
        setActiveIndex(activeIndex >= 0 ? activeIndex + 1 : 0);
        return;
      }
      if (listOpen) return; // bottom of the list: keep the highlight
      const next = recallNext(nav, history);
      if (next !== nav) {
        event.preventDefault();
        setListDismissed(true);
        setNav(next);
        setValue(next.index === null ? next.draft : (history[next.index] ?? ""));
      }
    }
  };

  return (
    <section
      aria-label="Command prompt"
      className="shrink-0 bg-term-bg [padding-bottom:env(safe-area-inset-bottom)]"
    >
      <div className={cn(TERM_COLUMN, "term-prompt-column py-2")}>
        <div className="relative font-mono text-sm">
          <div className="term-command-line relative flex items-center border-y border-term-surface2">
            <label htmlFor="term-prompt" className="sr-only">
              Terminal command
            </label>
            <button
              type="button"
              title="Run command"
              aria-label="Run command"
              className={cn(
                "-ml-4 flex min-h-touch w-11 min-w-touch shrink-0 items-center pl-4",
                "text-xl text-term-accent sm:-ml-5 sm:pl-5",
              )}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                inputRef.current?.focus();
                submit();
              }}
            >
              ›
            </button>
            <input
              ref={inputRef}
              id="term-prompt"
              data-sentry-mask
              type="text"
              role="combobox"
              aria-expanded={listOpen}
              aria-controls={listOpen ? "term-suggestions" : undefined}
              aria-describedby={
                shortcutsOpen ? "term-prompt-hints term-shortcuts" : "term-prompt-hints"
              }
              aria-autocomplete={suffix ? "both" : "list"}
              aria-activedescendant={
                listOpen && activeIndex >= 0 ? `term-suggestion-${activeIndex}` : undefined
              }
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              enterKeyHint="go"
              spellCheck={false}
              placeholder="Type a command or 2 + 2"
              value={value}
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={() => setComposing(false)}
              onSelect={({ currentTarget }) => {
                setAtEnd(currentTarget.selectionStart === currentTarget.value.length);
              }}
              onBlur={() => {
                setListDismissed(true);
                setActiveIndex(-1);
              }}
              onFocus={() => {
                if (value === "?") setListDismissed(false);
              }}
              onChange={(event) => {
                setValue(event.target.value);
                setAtEnd(event.target.selectionStart === event.target.value.length);
                setInsertionNotice("");
                setListDismissed(false);
                setActiveIndex(-1);
              }}
              onPaste={(event) => {
                if (!rejectsMultiline(event.currentTarget, event.clipboardData.getData("text"))) {
                  return;
                }
                event.preventDefault();
                setInsertionNotice("Multiline SQL was not pasted. Use /sql --open for the editor.");
              }}
              onDrop={(event) => {
                const text = event.dataTransfer.getData("text");
                if (!rejectsMultiline(event.currentTarget, text, true)) return;
                event.preventDefault();
                setInsertionNotice("Multiline SQL was not dropped. Use /sql --open for the editor.");
              }}
              onKeyDown={handleKeyDown}
              className={cn(
                "min-h-touch w-full min-w-0 bg-transparent text-term-fg outline-none",
                "[caret-color:var(--term-accent)] placeholder:text-term-muted",
              )}
            />
            {suffix && (
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-x-0 ml-7 select-none truncate",
                  "text-term-muted sm:ml-6",
                )}
                style={{ paddingLeft: `${value.length}ch` }}
              >
                {suffix}
              </span>
            )}
          </div>
          {listOpen && (
            <ul
              id="term-suggestions"
              role="listbox"
              aria-label="Command suggestions"
              className={cn(
                "absolute bottom-full inset-x-0 z-10 mb-1 overflow-y-auto py-1",
                "rounded-md border border-term-surface2 bg-[var(--term-card)] shadow-md",
              )}
            >
              {suggestions.map((command, index) => (
                <li
                  key={command.name}
                  id={`term-suggestion-${index}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => acceptSuggestion(command.input)}
                  className="flex min-h-touch cursor-pointer items-center gap-2 px-3 py-2 text-sm sm:gap-3"
                >
                  <span aria-hidden="true" className="w-2 shrink-0 text-term-accent">
                    {index === activeIndex ? "›" : ""}
                  </span>
                  <span className={cn(
                    "flex shrink-0 items-baseline gap-2 overflow-hidden sm:w-32",
                    command.name.startsWith("--") && "sm:w-auto sm:min-w-32",
                  )}>
                    <span className="shrink-0 text-[var(--term-strong)]">{command.name}</span>
                    {command.aliases.length > 0 && (
                      <span className="hidden truncate text-xs text-term-muted sm:inline">
                        {command.aliases.map((alias) => `/${alias}`).join(", ")}
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 truncate text-term-muted">{command.summary}</span>
                  {command === completion && (
                    <kbd
                      aria-hidden="true"
                      className={cn(
                        "ml-auto shrink-0 rounded border border-[var(--term-rim)] px-1.5",
                        "font-mono text-xs leading-5 text-term-fg",
                      )}
                    >
                      Tab
                    </kbd>
                  )}
                </li>
              ))}
            </ul>
          )}
          {shortcutsOpen && (
            <section
              id="term-suggestions"
              aria-labelledby="term-shortcuts-title"
              className={cn(
                "absolute bottom-full inset-x-0 z-10 mb-1 overflow-y-auto",
                "rounded-md border border-term-surface2 bg-[var(--term-card)] p-4 shadow-md",
              )}
            >
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h2 id="term-shortcuts-title" className="text-sm text-term-fg">
                  Keyboard shortcuts
                </h2>
                <span className="text-xs text-term-muted">Esc to dismiss</span>
              </div>
            <dl id="term-shortcuts" className="grid grid-cols-[7rem_1fr] gap-x-4 gap-y-2 text-xs">
                {TERMINAL_SHORTCUTS.map((shortcut) => (
                  <div key={shortcut.key} className="contents">
                    <dt className="text-[var(--term-strong)]">{shortcut.key}</dt>
                    <dd className="text-term-muted">{shortcut.description}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
        <div
          className="term-hints mt-1 flex items-center justify-between gap-1
            font-mono text-xs leading-4 text-term-muted"
        >
          <span id="term-prompt-hints">
            <span role="status">{insertionNotice}</span>
            {!insertionNotice && (completion
              ? `Tab to complete ${completion.name}`
              : command?.flags
              ? `-- for flags · /help ${command.name}`
              : (
                <>
                  /<span className="max-[355px]:hidden"> for</span> commands · ?
                  <span className="max-[355px]:hidden"> for</span> shortcuts
                </>
              ))}
          </span>
          <span className="term-run-hint hidden sm:inline">Enter to run</span>
          {children}
        </div>
        <div role="status" className="sr-only">
          {shortcutsOpen ? "Keyboard shortcuts open. Press Escape or Backspace to dismiss." : ""}
        </div>
      </div>
    </section>
  );
}
