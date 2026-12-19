"use client";

import packageJson from "@/package.json";
import { cn } from "@/lib/utils";
import { TERM_COLUMN } from "./column";
import { DitherWordmark } from "./dither-wordmark";

interface HomeViewProps {
  /** Runs a starter command or expression through the shell. */
  onRun?: (input: string) => void;
  /** Opens the right-hand Tools tray directly. */
  onOpenTools?: () => void;
  /** Opens the right-hand Help & shortcuts tray directly. */
  onOpenHelp?: () => void;
  /** Centers the splash vertically when scrollback is empty. */
  centered?: boolean;
}

/**
 * The minimal terminal entry screen: deterministic dithered wordmark,
 * version/local status line, and one inline row of clickable starter tips.
 */
export function HomeView({
  onRun,
  onOpenTools,
  onOpenHelp,
  centered = false,
}: HomeViewProps = {}) {
  const tipButtonClass = cn(
    "inline-flex min-h-touch items-center gap-1.5 rounded-md px-2",
    "font-mono text-xs text-term-muted transition-colors",
    "hover:bg-[var(--term-low)] hover:text-term-fg",
    "focus-visible:bg-[var(--term-low)] focus-visible:text-term-fg",
  );

  return (
    <div
      id="term-home"
      className={cn(
        TERM_COLUMN,
        "flex flex-col items-center text-center",
        centered ? "my-auto py-8 pb-12" : "py-10",
      )}
    >
      <h2 className="sr-only">Welcome to astraa</h2>

      <DitherWordmark className="w-[min(472px,92vw)] sm:w-[472px]" />

      <div className="mt-4 inline-flex items-center gap-2.5 font-mono text-xs text-term-muted">
        <span className="term-chip inline-flex items-center rounded border px-1.5 py-0.5 text-[11px]">
          {`v${packageJson.version}`}
        </span>
        <span aria-hidden="true" className="opacity-45">
          ·
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-term-green" />
          locally
        </span>
      </div>

      <nav
        aria-label="Quick start"
        className="mt-7 flex flex-wrap items-center justify-center gap-x-1 gap-y-1 font-mono text-xs"
      >
        <button type="button" onClick={() => onRun?.("/help")} className={tipButtonClass}>
          <span className="text-[var(--term-strong)]">/help</span>
          <span>commands</span>
        </button>
        <span aria-hidden="true" className="hidden text-term-muted opacity-40 sm:inline">
          ·
        </span>
        <button
          type="button"
          onClick={() => (onOpenTools ? onOpenTools() : onRun?.("/tools"))}
          className={tipButtonClass}
        >
          <span className="text-[var(--term-strong)]">/tools</span>
          <span>browse</span>
        </button>
        <span aria-hidden="true" className="hidden text-term-muted opacity-40 sm:inline">
          ·
        </span>
        <button type="button" onClick={() => onRun?.("2 + 2")} className={tipButtonClass}>
          <span className="text-[var(--term-strong)]">2 + 2</span>
          <span>calculate</span>
        </button>
        <span aria-hidden="true" className="hidden text-term-muted opacity-40 sm:inline">
          ·
        </span>
        <button
          type="button"
          onClick={() => (onOpenHelp ? onOpenHelp() : onRun?.("/help"))}
          className={tipButtonClass}
        >
          <span className="text-[var(--term-strong)]">?</span>
          <span>shortcuts</span>
        </button>
      </nav>
    </div>
  );
}
