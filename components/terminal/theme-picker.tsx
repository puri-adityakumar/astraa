"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, Check, ChevronDown, Monitor, Settings2, X } from "lucide-react";
import { TERM_THEME_AUTO, type TermTheme } from "@/lib/terminal/cookies";
import { getScheme, SCHEME_IDS, themeName } from "@/lib/terminal/themes";
import { cn } from "@/lib/utils";
import { ConfigPanel } from "./config-panel";
import { useTerminalTheme } from "./terminal-theme";

const OPTIONS = [...SCHEME_IDS, TERM_THEME_AUTO];

function Swatches({ theme }: { theme: TermTheme }) {
  if (theme === "auto") return <Monitor aria-hidden="true" className="size-4" />;
  const { bg, fg, accent } = getScheme(theme).colors;
  return (
    <span aria-hidden="true" className="term-swatches">
      {[bg, fg, accent].map((color, index) => (
        <span key={index} style={{ backgroundColor: color }} />
      ))}
    </span>
  );
}

export function ThemeTrigger({ open, onOpen }: { open: boolean; onOpen: () => void }) {
  const { theme } = useTerminalTheme();
  const name = themeName(theme);
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open ? "term-picker" : undefined}
      aria-label={`Change flavour: ${name}`}
      title={`Change flavour: ${name}`}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.stopPropagation();
      }}
      className="term-trigger flex min-h-touch min-w-0 items-center rounded-lg border font-mono"
    >
      <Swatches theme={theme} />
      <span className="min-w-0 text-left">{name}</span>
      <ChevronDown className="ml-auto size-4 shrink-0 text-term-muted" aria-hidden="true" />
    </button>
  );
}

const ICON_BUTTON = cn(
  "flex min-h-touch min-w-touch items-center justify-center rounded-md",
  "text-term-muted hover:bg-[var(--term-low)] hover:text-term-fg",
);

function visibleTrigger(): HTMLButtonElement | undefined {
  return Array.from(document.querySelectorAll<HTMLButtonElement>(".term-trigger"))
    .find((button) => button.offsetWidth > 0);
}

export function ThemePicker({ onClose }: { onClose: () => void }) {
  const { theme, setTheme, setPreview } = useTerminalTheme();
  const [settings, setSettings] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const selectedRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      dialog.close();
      setPreview(null);
      if (document.activeElement === document.body) visibleTrigger()?.focus();
    };
  }, [setPreview]);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || settings) return;
    const position = () => {
      const box = visibleTrigger()?.getBoundingClientRect();
      if (!box) return;
      const centered = (window.innerWidth - dialog.offsetWidth) / 2;
      const left = window.innerWidth >= 768 ? box.left : centered;
      const top = Math.min(box.bottom + 6, window.innerHeight - dialog.offsetHeight - 8);
      dialog.style.left = `${Math.max(8, left)}px`;
      dialog.style.top = `${Math.max(8, top)}px`;
    };
    position();
    window.addEventListener("resize", position);
    return () => {
      window.removeEventListener("resize", position);
      dialog.style.removeProperty("left");
      dialog.style.removeProperty("top");
    };
  }, [settings]);

  useLayoutEffect(() => {
    if (settings) return;
    selectedRef.current?.focus({ preventScroll: true });
    selectedRef.current?.scrollIntoView({ block: "nearest" });
  }, [theme, settings]);

  function preview(event: KeyboardEvent): void {
    const current = OPTIONS.indexOf(theme);
    const count = OPTIONS.length;
    let index: number;
    switch (event.key) {
      case "ArrowDown":
      case "ArrowRight":
        index = (current + 1) % count;
        break;
      case "ArrowUp":
      case "ArrowLeft":
        index = (current + count - 1) % count;
        break;
      case "Home":
        index = 0;
        break;
      case "End":
        index = count - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const next = OPTIONS[index];
    if (next) setPreview(next);
  }

  return (
    <dialog
      id="term-picker"
      ref={dialogRef}
      aria-labelledby="term-picker-heading"
      aria-describedby={settings ? "term-config-keys" : "term-picker-hints"}
      className={settings ? "term-settings" : "term-flavours"}
      onKeyDown={(event) => event.stopPropagation()}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex min-h-0 flex-col px-2 font-mono">
        <header className="flex min-h-12 items-center border-b border-term-surface2 pl-2">
          <h2 id="term-picker-heading" className="mr-auto text-sm font-semibold">
            {settings ? "Settings" : "Terminal flavour"}
          </h2>
          <button
            type="button"
            aria-label={settings ? "Back to flavours" : "All themes and interface settings"}
            title={settings ? "Back to flavours" : "All themes and interface settings"}
            className={ICON_BUTTON}
            onClick={() => {
              setPreview(null);
              setSettings(!settings);
            }}
          >
            {settings ? (
              <ArrowLeft className="size-4" aria-hidden="true" />
            ) : (
              <Settings2 className="size-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            aria-label="Close settings"
            className={ICON_BUTTON}
            onClick={onClose}
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>
        {settings ? (
          <ConfigPanel />
        ) : (
          <>
            <div
              role="listbox"
              aria-label="Terminal flavours"
              onKeyDown={preview}
              className="my-1.5 max-h-[274px] space-y-0.5 overflow-y-auto overscroll-contain"
            >
              {OPTIONS.map((option) => {
                const selected = option === theme;
                return (
                  <button
                    key={option}
                    ref={selected ? selectedRef : null}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => {
                      setTheme(option);
                      onClose();
                    }}
                    className={cn(
                      "flex min-h-touch w-full items-center gap-3 rounded-lg px-2.5 text-sm",
                      selected
                        ? "bg-[var(--term-soft)] text-[var(--term-strong)]"
                        : "hover:bg-[var(--term-low)]",
                    )}
                  >
                    <Swatches theme={option} />
                    <span className="text-left">{themeName(option)}</span>
                    {selected && <Check className="ml-auto size-4 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
            <div
              id="term-picker-hints"
              className={cn(
                "flex justify-between gap-1 border-t border-term-surface2 px-2 py-3",
                "text-[11px] leading-4 text-term-muted",
              )}
            >
              <span>↑ ↓ Preview</span>
              <span>↵ Apply</span>
              <span>Esc Cancel</span>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
