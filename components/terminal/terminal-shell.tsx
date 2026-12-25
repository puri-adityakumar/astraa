"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  browserHistoryBack,
  browserHistoryForward,
  navigateBrowser,
  type BrowserHistory,
} from "@/lib/terminal/browser-history";
import { homeMetadata, toolMetadataBySlug, toolsMetadata } from "@/lib/site-metadata";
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
import { PageStructuredData } from "@/components/page-structured-data";
import { SkipLink } from "@/components/skip-link";
import { TERM_COLUMN } from "./column";
import { BrowserPanel } from "./browser-panel";
import { switchToLegacyFlavour } from "./flavour-switch";
import { FoldoutMark } from "./foldout-mark";
import { HomeView } from "./home-view";
import { PanelHost } from "./panel-host";
import { PromptBar } from "./prompt-bar";
import { RightTray } from "./right-tray";
import { WorkspaceLauncher, type TrayTab } from "./workspace-menu";
import { Scrollback } from "./scrollback";
import { usePanelUrl } from "./use-panel-url";
import { useTerminalTheme } from "./terminal-theme";

interface TerminalShellProps {
  initialTool?: ToolSlug;
  directory?: boolean;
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

function isRichTextTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.tagName === "TEXTAREA" || target.isContentEditable;
}

/**
 * The terminal shell: a minimal top-left brand header, a full-width scrolling
 * main column with the centered home splash, scrollback and open tool panel,
 * the interactive prompt pinned to the bottom, and a workspace menu.
 * Submitted lines run through the command registry; everything stays
 * in memory — nothing here persists.
 */
export function TerminalShell({ initialTool, directory }: TerminalShellProps) {
  const [trayTab, setTrayTab] = useState<TrayTab | null>(null);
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
  // The browser panel is session state like the scrollback: no URL sync, no
  // persistence. The object (not just the url) is the open flag so the start
  // page (url null) still keeps the panel open, and it carries the panel's
  // back/forward stacks (cross-origin frame history is not inspectable).
  const [browser, setBrowser] = useState<BrowserHistory | null>(null);
  const closeBrowser = useCallback(() => setBrowser(null), []);
  const closeAuxiliaryPanels = useCallback(() => {
    setBrowser(null);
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
  const workspaceRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const [sheet, setSheet] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef<{ id: number; request: ScrollRequest } | null>(null);
  const previousPanelRef = useRef<ToolSlug | "browser" | null>(null);
  const seededToolRef = useRef<string | null>(null);
  const nextIdRef = useRef(transcript?.nextId ?? 0);
  const generationRef = useRef(0);

  useLayoutEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;
    const viewport = window.visualViewport;
    const coarse = window.matchMedia("(pointer: coarse)");
    const sync = () => {
      const height = viewport?.scale === 1 ? viewport.height : window.innerHeight;
      shell.style.setProperty("--term-height", `${height}px`);
      shell.toggleAttribute("data-short", height <= 480);
      setSheet(window.innerWidth < 768 || (coarse.matches && height <= 500));
    };
    sync();
    window.addEventListener("resize", sync);
    viewport?.addEventListener("resize", sync);
    return () => {
      window.removeEventListener("resize", sync);
      viewport?.removeEventListener("resize", sync);
    };
  }, []);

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
  }, [close, forgetPassword]);

  const showHome = () => {
    forgetPassword();
    close();
    setBrowser(null);
    setTrayTab(null);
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

  // Global keyboard shortcuts: Ctrl+L clears the screen; Ctrl/Cmd+B toggles the Tools tray.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (event.ctrlKey && !event.altKey && !event.metaKey && key === "l") {
        event.preventDefault();
        if (!workspaceRef.current?.inert) clearScreen();
        return;
      }
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey &&
        key === "b" &&
        !isRichTextTarget(event.target)
      ) {
        event.preventDefault();
        setTrayTab((current) => (current === "tools" ? null : "tools"));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [clearScreen]);

  // Runs a submitted line (typed or clicked from a row) through the
  // registry: echoes it in the scrollback and executes its result.
  const handleSubmit = useCallback(
    async (input: string, fromCatalogue = false) => {
      if (input.trim() === "") return;
      const id = ++nextIdRef.current;
      const generation = generationRef.current;
      const parsed = parseInput(input);
      const name = parsed.kind === "command" ? resolveCommand(parsed.name)?.name : undefined;
      const settings = name === "theme" || name === "tools";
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
        if (action.kind === "themes") {
          if (id === nextIdRef.current) setTrayTab("theme");
          return;
        }
        if (action.kind === "legacy") switchToLegacyFlavour();
        if (action.kind === "tools") {
          if (id === nextIdRef.current) setTrayTab("tools");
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

  const activeSlug = browser !== null ? "browser" : panel;
  const metadata = route ? toolMetadataBySlug[route] : directory ? toolsMetadata : homeMetadata;

  return (
    <div
      ref={shellRef}
      data-sheet={sheet || undefined}
      className="term-shell relative flex overflow-hidden bg-term-bg text-term-fg"
    >
      {metadata && <PageStructuredData metadata={metadata} />}
      <div ref={workspaceRef} className="flex min-w-0 flex-1 flex-col">
        <SkipLink />
        <header className="term-header flex h-14 shrink-0 items-center px-5">
          <h1
            aria-label="Astraa"
            className="select-none whitespace-nowrap font-pixel text-lg text-term-fg"
          >
            <button
              type="button"
              aria-label="Astraa home"
              className="-ml-1.5 flex min-h-touch items-center gap-2.5 rounded-md px-1.5"
              onClick={showHome}
            >
              <FoldoutMark className="size-6 shrink-0 text-term-accent" />
              astraa
            </button>
          </h1>
        </header>
        <main
          ref={mainRef}
          aria-label="Transcript"
          id="main-content"
          tabIndex={transcriptTabStop ? 0 : -1}
          className="flex min-h-0 flex-1 flex-col overflow-y-auto"
        >
          <div className="flex min-h-full flex-1 flex-col">
            {entries.length > 0 && (
              <div
                ref={transcriptRef}
                className={cn(
                  TERM_COLUMN,
                  "py-8",
                  privateResult && "[@media(max-height:400px)]:py-1",
                )}
              >
                <Scrollback
                  entries={entries}
                  privateResult={privateResult}
                  onRun={runFromPrompt}
                />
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
              <HomeView
                centered={entries.length === 0}
                onRun={runFromCatalogue}
                onOpenTools={() => setTrayTab("tools")}
                onOpenHelp={() => setTrayTab("help")}
              />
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
        >
          <WorkspaceLauncher
            open={trayTab !== null}
            onClick={() => setTrayTab(trayTab ? null : "menu")}
          />
        </PromptBar>
      </div>
      <RightTray
        sheet={sheet}
        workspaceRef={workspaceRef}
        activeTab={trayTab}
        activeSlug={activeSlug}
        onSelectTab={setTrayTab}
        onRun={runFromCatalogue}
      />
      <span role="status" className="sr-only">
        {`Terminal flavour: ${theme}`}
      </span>
    </div>
  );
}
