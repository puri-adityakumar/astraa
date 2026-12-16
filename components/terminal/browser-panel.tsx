"use client";

import { useRef, useState, type FormEvent, type MouseEvent } from "react";
import { ArrowLeft, ArrowRight, ExternalLink, RotateCw } from "lucide-react";
import { parseBrowserAddress } from "@/lib/terminal/commands/browser";
import { cn } from "@/lib/utils";
import { PanelFrame } from "./panel-frame";
import type { BrowserHistory } from "@/lib/terminal/browser-history";

interface BrowserPanelProps {
  history: BrowserHistory;
  onBack: () => void;
  onForward: () => void;
  /** Reports a fresh visit (or null for the start page) to the shell. */
  onNavigate: (url: string | null) => void;
  onClose: () => void;
}

const NAV_BUTTON = cn(
  "flex min-h-touch min-w-touch shrink-0 items-center justify-center rounded-md",
  "text-term-muted hover:bg-term-surface2 hover:text-term-fg",
  "disabled:pointer-events-none disabled:opacity-40",
);

const NEW_TAB = cn(NAV_BUTTON, "ml-auto gap-1.5 px-2 font-mono text-xs");

/**
 * The browser panel: a sandboxed iframe with an address bar. The shell owns
 * the navigation state (current page plus back/forward stacks) — fresh
 * visits flow through onNavigate, history moves through onBack and
 * onForward, and the address field re-seeds from the canonical url via the
 * render-time prop sync below. Sites that send X-Frame-Options refuse to
 * embed; the ↗ button is the escape hatch. The iframe sandbox omits
 * allow-top-navigation, so framed pages can never navigate the terminal
 * itself.
 */
export function BrowserPanel({
  history,
  onBack,
  onForward,
  onNavigate,
  onClose,
}: BrowserPanelProps) {
  const { url, past, future } = history;
  const [address, setAddress] = useState(url ?? "");
  const [lastHistory, setLastHistory] = useState(history);
  const [invalid, setInvalid] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const addressRef = useRef<HTMLInputElement>(null);
  // A history move or /browser run re-seeds the field, even for a repeated URL.
  if (history !== lastHistory) {
    setLastHistory(history);
    setAddress(url ?? "");
    setInvalid(null);
  }

  const reload = () => setReloadKey((key) => key + 1);

  const traverse = (event: MouseEvent, remaining: number, move: () => void) => {
    if (event.detail === 0 && remaining === 1) {
      addressRef.current?.focus({ preventScroll: true });
    }
    move();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = parseBrowserAddress(address);
    if ("error" in result) {
      setInvalid(result.error);
      addressRef.current?.focus();
      return;
    }
    setAddress(result.url);
    setInvalid(null);
    if (result.url === url) {
      reload();
      return;
    }
    onNavigate(result.url);
  };

  return (
    <PanelFrame title="Browser" panelKey="browser" focusKey="browser" onClose={onClose}>
      <div className="flex flex-col gap-x-3 min-[540px]:flex-row">
        <form
          onSubmit={submit}
          noValidate
          className={cn(
            "flex min-w-0 flex-1 items-center border-b",
            invalid ? "border-term-red" : "border-term-surface2",
          )}
        >
          <label
            htmlFor="term-browser-address"
            className="shrink-0 font-mono text-xs text-term-muted"
          >
            Address
          </label>
          <input
            ref={addressRef}
            id="term-browser-address"
            type="text"
            inputMode="url"
            enterKeyHint="go"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={invalid !== null}
            aria-describedby={invalid !== null ? "term-browser-error" : undefined}
            value={address}
            onChange={(event) => {
              setAddress(event.target.value);
              setInvalid(null);
            }}
            placeholder="example.com"
            className={cn(
              "min-h-touch min-w-0 flex-1 px-2 font-mono text-base lg:text-sm",
              "bg-transparent text-term-fg placeholder:text-term-muted",
              "focus-visible:!outline-offset-[-2px]",
            )}
          />
          <button
            type="submit"
            className={cn(NAV_BUTTON, "font-mono text-xs font-medium text-[var(--term-strong)]")}
          >
            Go
          </button>
        </form>
        <div role="group" aria-label="Page controls" className="flex shrink-0 items-center">
          <button
            type="button"
            aria-label="Back"
            disabled={past.length === 0}
            onClick={(event) => traverse(event, past.length, onBack)}
            className={NAV_BUTTON}
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Forward"
            disabled={future.length === 0}
            onClick={(event) => traverse(event, future.length, onForward)}
            className={NAV_BUTTON}
          >
            <ArrowRight aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Reload"
            disabled={url === null}
            onClick={() => {
              setAddress(url ?? "");
              setInvalid(null);
              reload();
            }}
            className={NAV_BUTTON}
          >
            <RotateCw aria-hidden="true" className="size-4" />
          </button>
          {url !== null ? (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open in a new tab"
              className={NEW_TAB}
            >
              <ExternalLink aria-hidden="true" className="size-4" />
              New tab
            </a>
          ) : (
            <span aria-hidden="true" className={cn(NEW_TAB, "opacity-40")}>
              <ExternalLink className="size-4" />
              New tab
            </span>
          )}
        </div>
      </div>
      <div className="mt-1 font-mono text-xs">
        <p id="term-browser-error" role="alert" className="text-term-red">
          {invalid}
        </p>
        {invalid === null && (
          <p className="text-term-muted">If a site blocks embedding, use New tab.</p>
        )}
      </div>
      {url !== null ? (
        <iframe
          key={reloadKey}
          src={url}
          title="Browser panel page"
          referrerPolicy="no-referrer-when-downgrade"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
          className={cn(
            "mt-3 block h-[60dvh] min-h-40 w-full rounded-md",
            "border border-term-surface2 bg-term-bg",
          )}
        />
      ) : (
        <div
          className={cn(
            "mt-3 flex min-h-32 flex-col justify-center gap-1 rounded-md px-4",
            "border border-term-surface2 font-mono text-xs text-term-muted",
          )}
        >
          <p className="text-term-fg">No page open</p>
          <p>Enter an address, or run <code>/browser example.com</code>.</p>
        </div>
      )}
    </PanelFrame>
  );
}
