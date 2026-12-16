"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Menu } from "lucide-react";
import {
  browserHistoryBack,
  browserHistoryForward,
  navigateBrowser,
  type BrowserHistory,
} from "@/lib/terminal/browser-history";
import { inlineExample } from "@/lib/terminal/help";
import { appendHistoryEntry } from "@/lib/terminal/history";
import { outputToLiveText } from "@/lib/terminal/live-text";
import { parseInput } from "@/lib/terminal/parse";
import { commandForSlug, resolveCommand, runInput } from "@/lib/terminal/registry";
import {
  scrollAction,
  transcriptOverflows,
  type ScrollRequest,
} from "@/lib/terminal/scroll-policy";
import {
  appendScrollbackEntry,
  completeScrollbackEntry,
  rememberedOutput,
  type PrivateResult,
  type ScrollbackEntry,
} from "@/lib/terminal/scrollback";
import { isCommandOnly, type OutputBlock, type ToolSlug } from "@/lib/terminal/types";
import { cn } from "@/lib/utils";
import { SkipLink } from "@/components/skip-link";
import { TERM_COLUMN } from "./column";
import { BrowserPanel } from "./browser-panel";
import { switchToLegacyFlavour } from "./flavour-switch";
import { FoldoutMark } from "./foldout-mark";
import { HomeView } from "./home-view";
import { LeftRail } from "./left-rail";
import { PanelHost } from "./panel-host";
import { PromptBar } from "./prompt-bar";
import { Scrollback } from "./scrollback";
import { RightPanel } from "./right-panel";
import { usePanelUrl } from "./use-panel-url";
import { useTerminalTheme } from "./terminal-theme";
import { ThemePicker, ThemeTrigger } from "./theme-picker";

interface TerminalShellProps {
  initialTool?: ToolSlug;
}

let transcript: {
  entries: ScrollbackEntry[];
  history: string[];
  catalogueAfter: number | null;
  answer: number;
  nextId: number;
  guide: ToolSlug | null;
} | undefined;

/**
 * Content inside the transcript that a keyboard can already reach: while the
 * column holds any of it, moving focus scrolls the column, so the region
 * itself does not need to be a tab stop (see transcriptTabStop below).
 */
const KEYBOARD_FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

function alignTranscript(main: HTMLElement, target: HTMLElement, edge: "top" | "bottom"): void {
  main.scrollTop += target.getBoundingClientRect()[edge] - main.getBoundingClientRect()[edge];
}

/**
 * The terminal shell: desktop identity and catalogue rails (or a tools drawer), a
 * scrolling main column with the home view, scrollback and the open tool
 * panel, and the interactive prompt pinned to the bottom. Submitted lines
 * run through the command registry; everything stays in memory — nothing
 * here persists.
 */
export function TerminalShell({ initialTool }: TerminalShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [entries, setEntries] = useState<ScrollbackEntry[]>(() => transcript?.entries ?? []);
  const [privateResult, setPrivateResult] = useState<PrivateResult | null>(null);
  const passwordRequest = useRef(0);
  const ansRef = useRef(transcript?.answer ?? 0);
  const forgetPassword = useCallback(() => {
    passwordRequest.current++;
    setPrivateResult(null);
  }, []);
  useEffect(() => {
    window.addEventListener("popstate", forgetPassword);
    window.addEventListener("pagehide", forgetPassword);
    return () => {
      window.removeEventListener("popstate", forgetPassword);
      window.removeEventListener("pagehide", forgetPassword);
    };
  }, [forgetPassword]);
  const [history, setHistory] = useState<string[]>(() => transcript?.history ?? []);
  const [catalogueAfter, setCatalogueAfter] = useState(() => transcript?.catalogueAfter ?? null);
  const [recovery, setRecovery] = useState<{ slug: ToolSlug; example: string } | null>(null);
  const [liveText, setLiveText] = useState("");
  const [configOpen, setConfigOpen] = useState(false);
  const openConfig = useCallback(() => setConfigOpen(true), []);
  const closeConfig = useCallback(() => setConfigOpen(false), []);
  // The browser panel is session state like the scrollback: no URL sync, no
  // persistence. The object (not just the url) is the open flag so the start
  // page (url null) still keeps the panel open, and it carries the panel's
  // back/forward stacks (cross-origin frame history is not inspectable).
  const [browser, setBrowser] = useState<BrowserHistory | null>(null);
  const closeBrowser = useCallback(() => setBrowser(null), []);
  const closeAuxiliaryPanels = useCallback(() => {
    setBrowser(null);
    setConfigOpen(false);
    setRecovery(null);
  }, []);
  // Coming-soon tools never open a panel: a direct load of
  // their URL prints the coming-soon line in the scrollback instead
  // (architecture §5 rule 5).
  const initialCommand =
    initialTool !== undefined ? commandForSlug(initialTool) : undefined;
  const initialComingSoon = initialCommand?.status === "coming-soon";
  const { panel: route, open, close } = usePanelUrl(
    initialComingSoon ? undefined : initialTool,
    closeAuxiliaryPanels,
  );
  const panel = isCommandOnly(route) ? null : route;
  const guideShownRef = useRef<ToolSlug | null>(transcript?.guide ?? null);
  const { theme, setTheme } = useTerminalTheme();
  const mainRef = useRef<HTMLElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef<{ id: number; request: ScrollRequest } | null>(null);
  const previousPanelRef = useRef<ToolSlug | "browser" | null>(null);
  const seededToolRef = useRef<string | null>(null);
  const nextIdRef = useRef(transcript?.nextId ?? 0);
  const generationRef = useRef(0);

  useLayoutEffect(() => {
    transcript = {
      entries,
      history,
      catalogueAfter,
      answer: ansRef.current,
      nextId: nextIdRef.current,
      guide: isCommandOnly(route) ? guideShownRef.current : null,
    };
  }, [entries, history, catalogueAfter, route]);

  useLayoutEffect(() => () => {
    generationRef.current++;
  }, []);

  // Browser and tool panels are mutually exclusive. close() also
  // rewinds a pushed /tools/<slug> history entry.
  // openBrowser is a fresh visit: drop the forward stack. Back and forward
  // move between the stacks without touching it.
  const openBrowser = useCallback(
    (url: string | null) => {
      close();
      setConfigOpen(false);
      setBrowser((current) => navigateBrowser(current, url));
    },
    [close],
  );
  const browserBack = useCallback(() => {
    setBrowser(browserHistoryBack);
  }, []);
  const browserForward = useCallback(() => {
    setBrowser(browserHistoryForward);
  }, []);

  const clearScreen = useCallback(() => {
    generationRef.current += 1;
    forgetPassword();
    ansRef.current = 0;
    setEntries([]);
    setLiveText("Screen cleared.");
    close();
    setBrowser(null);
    setConfigOpen(false);
  }, [close, forgetPassword]);

  const showHome = () => {
    forgetPassword();
    close();
    setBrowser(null);
    setCatalogueAfter(entries.at(-1)?.id ?? null);
    window.requestAnimationFrame(() => {
      const main = mainRef.current;
      if (!main) return;
      const home = main.querySelector<HTMLElement>("#term-home");
      if (home) alignTranscript(main, home, "top");
      document.getElementById("term-prompt")?.focus({ preventScroll: true });
    });
  };

  const returnToPanel = useCallback(() => {
    const main = mainRef.current;
    const target = main?.querySelector<HTMLElement>("[data-term-panel]");
    if (!main || !target) return;
    target.focus({ preventScroll: true });
    alignTranscript(main, target, "top");
  }, []);

  // Keep the newest output in view without pushing a freshly opened panel's
  // header (and its Esc hint) off the top: an opening or switching panel
  // scrolls to the top of the column, nonempty scrollback chases its newest
  // entry, and an empty history (the home view, fresh or after /clear) stays
  // at the top. Entries added while a panel stays open never scroll-jack.
  // Panel alignment re-applies while the panel settles: the tool client is
  // dynamically imported, so the panel grows after the first paint (chunk
  // compile on cold opens) and a one-shot scroll would strand it mid-view —
  // a scroll container also clamps, so the panel column carries min-h-dvh
  // (PanelFrame) to keep top-alignment reachable for short panels.
  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    const panelKey = browser !== null ? "browser" : panel;
    const panelChanged = previousPanelRef.current !== panelKey;
    previousPanelRef.current = panelKey;
    const reveal = revealRef.current;
    revealRef.current = null;
    const action = scrollAction({
      panelOpen: panelKey !== null,
      panelChanged,
      hasEntries: entries.length > 0,
      request: reveal && reveal.id === entries.at(-1)?.id ? reveal.request : null,
    });
    if (action === "panel") {
      const el = main.querySelector<HTMLElement>("[data-term-panel]");
      if (el) {
        const align = () => {
          if (!el.isConnected) return;
          alignTranscript(main, el, "top");
        };
        align();
        const observer = new ResizeObserver(align);
        observer.observe(el);
        const timeout = window.setTimeout(() => observer.disconnect(), 2000);
        return () => {
          window.clearTimeout(timeout);
          observer.disconnect();
        };
      }
    } else if (action === "bottom") {
      main.scrollTo({ top: main.scrollHeight });
    } else if (action === "top") {
      main.scrollTo({ top: 0 });
    } else if (action === "refocus") {
      returnToPanel();
    } else if (action === "answer" && transcriptRef.current) {
      alignTranscript(main, transcriptRef.current, "bottom");
    }
    return undefined;
  }, [entries, panel, browser, returnToPanel]);

  // The transcript is a scroll container, so keyboard users need a way to
  // move it (axe scrollable-region-focusable). It joins the tab order only
  // when both halves of that rule hold: the column overflows, and nothing
  // inside it is tabbable already — output like /help or an inline answer is
  // unreachable from the keyboard otherwise, while the home rows and panel
  // controls scroll the column as focus moves, so a stop there would only
  // lengthen the tab order. Chromium 127+ and Firefox already make such a
  // scroller a stop on their own, but that is a user-agent heuristic rather
  // than a guarantee, so the attribute states it. Re-measured every render —
  // output, panels and async answers all land in a render — and on resize,
  // the only other way the column gains or loses height.
  const [transcriptTabStop, setTranscriptTabStop] = useState(false);
  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    const measure = () => {
      const needsStop =
        transcriptOverflows(main.scrollHeight, main.clientHeight) &&
        main.querySelector(KEYBOARD_FOCUSABLE) === null;
      setTranscriptTabStop((current) => (current === needsStop ? current : needsStop));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(main);
    return () => observer.disconnect();
  });

  // Ctrl+L clears the screen like /clear, wherever the focus is.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (configOpen || menuOpen) return;
      if (
        event.ctrlKey &&
        !event.altKey &&
        !event.metaKey &&
        event.key.toLowerCase() === "l"
      ) {
        event.preventDefault();
        clearScreen();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [clearScreen, configOpen, menuOpen]);

  // Runs a submitted line (typed or clicked from a row) through the
  // registry: echoes it in the scrollback and executes its result.
  const handleSubmit = useCallback(
    async (input: string, fromCatalogue = false) => {
      if (input.trim() === "") return;
      const id = ++nextIdRef.current;
      const generation = generationRef.current;
      const parsed = parseInput(input);
      const name = parsed.kind === "command" ? resolveCommand(parsed.name)?.name : undefined;
      const settings = name === "theme" || name === "config";
      const password = name === "password";
      forgetPassword();
      const request = passwordRequest.current;
      if (!settings) {
        const pending = password && /(?:^|\s)--(?:words|memorable)(?:\s|$)/.test(input);
        const entry: ScrollbackEntry = pending
          ? { id, input: "/password", output: [{ type: "text", text: "Request canceled." }] }
          : { id, input: password ? "/password" : input, output: [] };
        setEntries((previous) => appendScrollbackEntry(previous, entry));
        if (pending) {
          setLiveText("Generating…");
          setPrivateResult({ id, output: [{ type: "text", text: "Generating…" }] });
        }
      }
      const result = await runInput(input, theme, ansRef.current);
      if (generation !== generationRef.current) return;
      if (password && request !== passwordRequest.current) return;
      if (result === null) return;
      if (result.type === "answer" && result.value !== undefined) ansRef.current = result.value;
      if (result.type === "builtin") {
        const { action } = result;
        if (action.kind === "clear") {
          clearScreen();
          return;
        }
        if (action.kind === "theme") {
          setTheme(action.theme);
          return;
        }
        if (action.kind === "legacy") switchToLegacyFlavour();
        if (action.kind === "config") {
          if (id === nextIdRef.current) setConfigOpen(true);
          return;
        }
      } else if (id === nextIdRef.current) {
        if (result.type === "answer" && (fromCatalogue || result.guide)) {
          window.requestAnimationFrame(() => {
            if (generation === generationRef.current && id === nextIdRef.current) {
              document.getElementById("term-prompt")?.focus({ preventScroll: true });
            }
          });
        }
        if (result.type === "browser") {
          if (browser) revealRef.current = { id, request: "refocus" };
          openBrowser(result.url);
        } else if (result.type === "answer" && result.guide) {
          closeAuxiliaryPanels();
          setCatalogueAfter(id);
          guideShownRef.current = result.guide;
          open(result.guide);
        } else if (result.type === "open" || result.type === "fallback") {
          setBrowser(null);
          setConfigOpen(false);
          setRecovery(null);
          if (result.slug === panel) revealRef.current = { id, request: "refocus" };
          open(result.slug);
        } else if (
          (panel || browser) &&
          (fromCatalogue || name === "help" || document.activeElement?.id === "term-prompt")
        ) {
          revealRef.current = { id, request: "answer" };
        }
      }
      let output: OutputBlock[];
      if (result.type === "fallback") {
        const command = commandForSlug(result.slug);
        const example = command && inlineExample(command);
        output = [{ type: "error", text: result.message }];
        if (example) {
          if (id === nextIdRef.current) setRecovery({ slug: result.slug, example });
          output.push({ type: "text", text: `Try ${example}` });
        }
      } else {
        output = result.output ?? [];
      }
      if (password) {
        setPrivateResult(output.some((block) => block.type === "secret") ? { id, output } : null);
      }
      const echo = password && output.some((block) => block.type === "error") ? "/password" : input;
      setEntries((previous) =>
        settings
          ? appendScrollbackEntry(previous, { id, input, output: rememberedOutput(output) })
          : completeScrollbackEntry(previous, id, output, echo),
      );
      setLiveText(outputToLiveText(output));
    },
    [
      clearScreen, theme, setTheme, open, openBrowser, browser, panel,
      forgetPassword, closeAuxiliaryPanels,
    ],
  );

  const runFromPrompt = useCallback((input: string): void => {
    setHistory((previous) => appendHistoryEntry(previous, input));
    document.getElementById("term-prompt")?.focus({ preventScroll: true });
    void handleSubmit(input);
  }, [handleSubmit]);

  function runFromCatalogue(input: string): void {
    void handleSubmit(input, true);
  }

  // Direct coming-soon loads use the same ordering and clear guards as typed commands.
  useEffect(() => {
    const command = initialCommand;
    if (!command || command.status !== "coming-soon") return;
    if (seededToolRef.current !== null) return;
    const frame = window.requestAnimationFrame(() => {
      seededToolRef.current = command.name;
      void handleSubmit(`/${command.name}`);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [initialCommand, handleSubmit]);

  useEffect(() => {
    if (!isCommandOnly(route)) {
      guideShownRef.current = null;
      return;
    }
    if (guideShownRef.current === route) return;
    const frame = window.requestAnimationFrame(() => {
      guideShownRef.current = route;
      void handleSubmit(`/${route} open`);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [route, handleSubmit]);

  return (
    <div className="flex h-dvh overflow-hidden bg-term-bg text-term-fg">
      <SkipLink />
      <LeftRail
        inert={menuOpen}
        pickerOpen={configOpen}
        onPickerOpen={openConfig}
        onHome={showHome}
        onHelp={() => void handleSubmit("/help")}
      />
      <div inert={menuOpen} className="flex min-w-0 flex-1 flex-col">
        <header
          className={cn(
            "flex h-14 shrink-0 items-center justify-between px-4",
            "border-b border-term-surface2 lg:hidden",
          )}
        >
          {/* Carries the page's accessible name while the left rail (the
              desktop h1) is hidden below 768px. */}
          <h1
            aria-label="Astraa"
            className="select-none whitespace-nowrap font-pixel text-base text-term-fg md:hidden"
          >
            <button
              type="button"
              aria-label="Astraa home"
              className="flex min-h-touch items-center gap-2"
              onClick={showHome}
            >
              <FoldoutMark className="size-5 text-term-accent" />
              astraa
            </button>
          </h1>
          <div className="contents md:hidden">
            <ThemeTrigger open={configOpen} onOpen={openConfig} />
          </div>
          <button
            ref={menuButtonRef}
            type="button"
            aria-label="Tools menu"
            aria-expanded={menuOpen}
            aria-controls="term-tools-panel"
            onClick={() => setMenuOpen((open) => !open)}
            className={cn(
              "ml-2 flex min-h-touch min-w-touch shrink-0 items-center justify-center gap-2 px-3",
              "font-mono text-xs text-term-muted rounded-md",
              "hover:bg-[var(--term-low)] hover:text-term-fg md:ml-auto",
              "max-[359px]:ml-[5px] max-[359px]:px-[5px]",
            )}
          >
            <span>Tools</span>
            <Menu aria-hidden="true" className="size-4" />
          </button>
        </header>
        {/* The transcript is the page's main landmark, and it is also a
            keyboard stop whenever its content would otherwise be
            unscrollable (see transcriptTabStop): Tab reaches it, and
            PageUp/PageDown, arrows and Space scroll it natively.
            role="region" would replace the main landmark, so the native
            role keeps its own name instead. */}
        <main
          ref={mainRef}
          aria-label="Transcript"
          id="main-content"
          tabIndex={transcriptTabStop ? 0 : -1}
          className="flex min-h-0 flex-1 flex-col overflow-y-auto"
        >
          <div className="min-h-0 flex-1">
            {entries.length > 0 && (
              <div
                ref={transcriptRef}
                className={cn(
                  TERM_COLUMN, "py-8", privateResult && "[@media(max-height:400px)]:py-1",
                )}
              >
                <Scrollback entries={entries} privateResult={privateResult} onRun={runFromPrompt} />
                {(panel || browser) && (
                  <button
                    type="button"
                    className="mt-2 min-h-touch font-mono text-xs text-[var(--term-strong)]"
                    onClick={returnToPanel}
                  >
                    ↓ Return to panel
                  </button>
                )}
              </div>
            )}
            {browser !== null ? (
              <BrowserPanel
                history={browser}
                onBack={browserBack}
                onForward={browserForward}
                onNavigate={openBrowser}
                onClose={closeBrowser}
              />
            ) : panel !== null ? (
              <PanelHost
                slug={panel}
                onClose={close}
                example={recovery?.slug === panel ? recovery.example : null}
              />
            ) : !route && (entries.length === 0 || entries.at(-1)?.id === catalogueAfter) ? (
              <HomeView onRun={runFromCatalogue} />
            ) : null}
            <div aria-live="polite" aria-atomic="true" className="sr-only">
              {liveText}
            </div>
          </div>
        </main>
        <PromptBar
          history={history}
          onSubmit={runFromPrompt}
          onEscape={isCommandOnly(route) ? showHome : undefined}
          autoFocus={panel === null && browser === null}
        />
      </div>
      <RightPanel
        open={menuOpen}
        onClose={closeMenu}
        triggerRef={menuButtonRef}
        onRun={runFromCatalogue}
      />
      {configOpen && <ThemePicker onClose={closeConfig} />}
      <span role="status" className="sr-only">
        {!configOpen && `Terminal flavour: ${theme}`}
      </span>
    </div>
  );
}
