"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from "react";
import Link from "next/link";
import {
  Check,
  Compass,
  Github,
  Monitor,
  Shield,
  X,
} from "lucide-react";
import { useReducedMotion } from "@/lib/animations/hooks";
import { toolCategories } from "@/lib/tools";
import { browserCommand } from "@/lib/terminal/commands/browser";
import { DEFAULT_TERM_THEME, TERM_THEME_AUTO, type TermTheme } from "@/lib/terminal/cookies";
import { getCommands } from "@/lib/terminal/registry";
import { commandsInCategory } from "@/lib/terminal/rows";
import { TERMINAL_SHORTCUTS } from "@/lib/terminal/shortcuts";
import { getScheme, SCHEMES, themeName } from "@/lib/terminal/themes";
import { isCommandOnly, type TerminalCommand, type ToolSlug } from "@/lib/terminal/types";
import { cn } from "@/lib/utils";
import { GITHUB_REPO_URL } from "@/lib/web/github";
import { DitherSweep } from "./dither-sweep";
import { useTerminalTheme } from "./terminal-theme";
import { toolShortName } from "./tool-names";
import { WorkspaceMenu, type TrayTab } from "./workspace-menu";

interface RightTrayProps {
  sheet: boolean;
  workspaceRef: RefObject<HTMLDivElement | null>;
  activeTab: TrayTab | null;
  activeSlug: ToolSlug | "browser" | null;
  onSelectTab: (tab: TrayTab | null) => void;
  onRun: (input: string) => void;
}

const DARK_THEMES: readonly TermTheme[] = SCHEMES
  .filter((scheme) => scheme.kind === "dark")
  .map((scheme) => scheme.id)
  .sort((a, b) => (a === DEFAULT_TERM_THEME ? -1 : b === DEFAULT_TERM_THEME ? 1 : 0));

const LIGHT_THEMES: readonly TermTheme[] = SCHEMES
  .filter((scheme) => scheme.kind === "light")
  .map((scheme) => scheme.id);

const THEME_OPTIONS: readonly TermTheme[] = [...DARK_THEMES, ...LIGHT_THEMES, TERM_THEME_AUTO];

const THEME_GROUPS: readonly { label: string; options: readonly TermTheme[] }[] = [
  { label: "Dark", options: DARK_THEMES },
  { label: "Light", options: LIGHT_THEMES },
  { label: "System", options: [TERM_THEME_AUTO] },
];

const SITE_LINKS = [
  { href: "/explore", label: "Explore", icon: Compass, external: false },
  { href: GITHUB_REPO_URL, label: "GitHub", icon: Github, external: true },
  { href: "/privacy", label: "Privacy", icon: Shield, external: false },
] as const;

const PANEL_TITLES: Record<TrayTab, string> = {
  menu: "Workspace",
  tools: "Tools",
  theme: "Theme",
  help: "Help & shortcuts",
};

interface GroupedTools {
  category: string;
  commands: TerminalCommand[];
}

function groupToolsByCategory(): GroupedTools[] {
  const registered = getCommands();
  return toolCategories
    .map(({ name }) => {
      const categoryTools: TerminalCommand[] = [...commandsInCategory(registered, name)];
      if (browserCommand.category === name) {
        categoryTools.unshift(browserCommand);
      }
      return { category: name, commands: categoryTools };
    })
    .filter((group) => group.commands.length > 0);
}

function TrayThemeSwatches({ theme }: { theme: TermTheme }) {
  if (theme === "auto") {
    return (
      <span aria-hidden="true" className="inline-flex w-10 items-center justify-center">
        <Monitor className="size-4 text-term-muted" />
      </span>
    );
  }
  const { bg, fg, accent } = getScheme(theme).colors;
  return (
    <span aria-hidden="true" className="term-swatches">
      {[bg, fg, accent].map((color, index) => (
        <span key={index} style={{ backgroundColor: color }} />
      ))}
    </span>
  );
}

function TrayToolRow({
  command,
  active,
  onRun,
}: {
  command: TerminalCommand;
  active: boolean;
  onRun: (input: string) => void;
}) {
  const label = command.slug !== null ? toolShortName(command.slug) : "Browser";
  const rowClass = cn(
    "group flex min-h-touch w-full items-center justify-between gap-2 rounded-md px-2.5",
    "font-mono text-xs no-underline transition-colors",
    active
      ? "bg-[var(--term-soft)] text-[var(--term-strong)] shadow-[inset_2px_0_var(--term-accent)]"
      : "text-term-fg hover:bg-[var(--term-low)] focus-visible:bg-[var(--term-low)]",
  );
  const content = (
    <>
      <span className="min-w-0 truncate">{label}</span>
      <span
        className={cn(
          "shrink-0 text-[11px]",
          active ? "text-[var(--term-strong)]" : "text-term-muted group-hover:text-term-fg",
        )}
      >
        {command.status === "coming-soon" ? "soon" : `/${command.name}`}
      </span>
    </>
  );

  if (command.status === "coming-soon" || command.slug === null) {
    return (
      <button
        type="button"
        aria-current={active ? "true" : undefined}
        onClick={() => onRun(`/${command.name}`)}
        className={cn(rowClass, "text-left")}
      >
        {content}
      </button>
    );
  }

  const slug = command.slug;
  return (
    <a
      href={`/tools/${slug}`}
      aria-current={active ? "true" : undefined}
      onClick={(event) => {
        if (
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }
        event.preventDefault();
        onRun(`/${command.name}${isCommandOnly(slug) ? " open" : ""}`);
      }}
      className={rowClass}
    >
      {content}
    </a>
  );
}

interface ThemeSweep {
  theme: TermTheme;
  id: number;
}

/**
 * Theme listbox. Moving the selection to a row (click or arrow keys) sweeps a
 * short Bayer dither band across that row, left to right, in the new accent.
 */
function TrayThemeList() {
  const { theme, setTheme, setPreview } = useTerminalTheme();
  const reduceMotion = useReducedMotion();
  const [sweep, setSweep] = useState<ThemeSweep | null>(null);
  const sweepCount = useRef(0);

  const sweepRow = (option: TermTheme) => {
    if (reduceMotion || option === theme) return;
    sweepCount.current += 1;
    setSweep({ theme: option, id: sweepCount.current });
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const current = THEME_OPTIONS.indexOf(theme);
    const count = THEME_OPTIONS.length;
    let nextIndex: number;
    switch (event.key) {
      case "ArrowDown":
      case "ArrowRight":
        nextIndex = (current + 1) % count;
        break;
      case "ArrowUp":
      case "ArrowLeft":
        nextIndex = (current + count - 1) % count;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = count - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const next = THEME_OPTIONS[nextIndex];
    if (!next) return;
    sweepRow(next);
    setPreview(next);
    event.currentTarget.querySelectorAll<HTMLButtonElement>("[role=option]")[nextIndex]?.focus();
  };

  return (
    <div
      role="listbox"
      aria-label="Terminal colour schemes"
      onKeyDown={handleKeyDown}
      className="space-y-5"
    >
      {THEME_GROUPS.map(({ label, options }) => (
        <section key={label}>
          <h3
            className={cn(
              "mb-1.5 flex items-center justify-between px-2.5",
              "font-mono text-[11px] text-term-muted",
            )}
          >
            <span>{label}</span>
            {options.length > 1 && <span>{options.length}</span>}
          </h3>
          <div className="space-y-0.5">
            {options.map((option) => {
              const selected = option === theme;
              const isDefault = option === DEFAULT_TERM_THEME;
              const sweepId = sweep?.theme === option ? sweep.id : null;
              return (
                <button
                  key={option}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => {
                    sweepRow(option);
                    setTheme(option);
                  }}
                  className={cn(
                    "relative flex min-h-touch w-full items-center overflow-hidden",
                    "rounded-md px-2.5 font-mono text-xs transition-colors duration-150",
                    selected
                      ? "bg-[var(--term-soft)] text-[var(--term-strong)]"
                      : "text-term-fg hover:bg-[var(--term-low)]",
                  )}
                >
                  {sweepId !== null && (
                    <DitherSweep
                      key={sweepId}
                      onDone={() =>
                        setSweep((current) => (current?.id === sweepId ? null : current))
                      }
                    />
                  )}
                  <span className="relative flex min-w-0 flex-1 items-center gap-3">
                    <TrayThemeSwatches theme={option} />
                    <span className="min-w-0 truncate text-left">{themeName(option)}</span>
                    {isDefault && (
                      <span className="ml-auto shrink-0 text-[10px] text-term-muted">
                        default
                      </span>
                    )}
                    {selected && (
                      <Check
                        className={cn("size-3.5 shrink-0", !isDefault && "ml-auto")}
                        aria-hidden="true"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

export function RightTray({
  sheet,
  workspaceRef,
  activeTab,
  activeSlug,
  onSelectTab,
  onRun,
}: RightTrayProps) {
  const { setPreview } = useTerminalTheme();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const groupedTools = useMemo(() => groupToolsByCategory(), []);

  const closePanel = useCallback(() => {
    setPreview(null);
    onSelectTab(null);
  }, [onSelectTab, setPreview]);

  const runAndClose = (input: string) => {
    closePanel();
    onRun(input);
  };

  // Clear live theme preview whenever the Theme tab closes.
  useEffect(() => {
    if (activeTab !== "theme") setPreview(null);
  }, [activeTab, setPreview]);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    const workspace = workspaceRef.current;
    if (!workspace) return;
    if (!activeTab || !panel) {
      if (!workspace.contains(document.activeElement)) {
        returnFocusRef.current?.focus({ preventScroll: true });
      }
      returnFocusRef.current = null;
      return;
    }
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && focused !== document.body && !panel.contains(focused)) {
      returnFocusRef.current = focused;
    }
    workspace.inert = sheet;
    if (activeTab === "theme") {
      panel.querySelector<HTMLButtonElement>("[aria-selected=true]")?.focus();
    } else if (activeTab === "menu") {
      panel.querySelector<HTMLButtonElement>(".term-actions button")?.focus();
    } else if (sheet || !workspace.contains(focused)) {
      closeButtonRef.current?.focus();
    }
    const dismissOutside = (event: PointerEvent) => {
      const target = event.target;
      if (sheet || !(target instanceof Element) || panel.contains(target)) return;
      if (!target.closest("#term-launcher")) closePanel();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      const trapFocus = sheet || activeTab === "menu";
      if (event.key === "F8" && trapFocus) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (event.key === "Tab" && trapFocus) {
        const items = Array.from(panel.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled]):not([tabindex='-1'])",
        )).filter((item) => item.offsetWidth > 0);
        const first = items[0];
        const last = items[items.length - 1];
        if (document.activeElement === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        }
      }
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      closePanel();
    };
    window.addEventListener("pointerdown", dismissOutside);
    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.removeEventListener("pointerdown", dismissOutside);
      window.removeEventListener("keydown", handleKeyDown, true);
      workspace.inert = false;
    };
  }, [activeTab, closePanel, sheet, workspaceRef]);

  return (
    <>
      {activeTab !== null && sheet && (
        <button
          type="button"
          aria-label="Dismiss workspace"
          tabIndex={-1}
          onClick={closePanel}
          className="absolute inset-0 z-40 bg-black/45"
        />
      )}

      {activeTab !== null && (
        <div
          ref={panelRef}
          id="term-tray-panel"
          role="dialog"
          aria-modal={sheet}
          aria-label={PANEL_TITLES[activeTab]}
          data-view={activeTab}
          className={cn(
            "absolute z-50 flex min-h-0 flex-col overflow-hidden border-[var(--term-rim)]",
            "bg-[var(--term-card)] shadow-[0_8px_24px_#0004]",
            sheet
              ? "inset-x-0 bottom-0 rounded-t-[14px] border-t"
              : "right-4 top-14 w-[304px] rounded-lg border",
          )}
        >
          <div
            className={cn(
              "flex shrink-0 items-center justify-between pl-4 pr-2",
              activeTab === "menu" ? "term-menu-heading" : "h-14 border-b border-term-surface2",
            )}
          >
            <h2 className="font-mono text-[13px]">
              {PANEL_TITLES[activeTab]}
            </h2>
            <button
              ref={closeButtonRef}
              type="button"
              aria-label={`Close ${PANEL_TITLES[activeTab]}`}
              onClick={closePanel}
              className={cn(
                "flex min-h-touch min-w-touch items-center justify-center rounded-md",
                "text-term-muted hover:bg-[var(--term-low)] hover:text-term-fg",
              )}
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>

          <div
            key={activeTab}
            className={cn(
              "term-tray-scroll min-h-0 overflow-y-auto",
              activeTab !== "menu" && "p-3",
            )}
          >
            {activeTab === "menu" && <WorkspaceMenu onSelect={onSelectTab} />}
            {activeTab === "tools" && (
              <nav aria-label="Tools" className="space-y-5">
                {groupedTools.map(({ category, commands }) => (
                  <section key={category}>
                    <h3
                      className={cn(
                        "mb-1.5 flex items-center justify-between px-2.5",
                        "font-mono text-[11px] text-term-muted",
                      )}
                    >
                      <span>{category}</span>
                      <span>{commands.length}</span>
                    </h3>
                    <ul className="space-y-0.5">
                      {commands.map((command) => {
                        const isActive =
                          command.slug !== null
                            ? activeSlug === command.slug
                            : activeSlug === "browser";
                        return (
                          <li key={command.name}>
                            <TrayToolRow
                              command={command}
                              active={isActive}
                              onRun={runAndClose}
                            />
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
              </nav>
            )}

            {activeTab === "theme" && <TrayThemeList />}

            {activeTab === "help" && (
              <div className="space-y-6 font-mono">
                <section>
                  <h3 className="mb-2.5 px-2.5 text-[11px] text-term-muted">
                    Keyboard shortcuts
                  </h3>
                  <dl className="space-y-1.5 px-2.5 text-xs">
                    {TERMINAL_SHORTCUTS.map((shortcut) => (
                      <div
                        key={shortcut.key}
                        className="flex items-baseline justify-between gap-3"
                      >
                        <dt className="shrink-0 text-[var(--term-strong)]">{shortcut.key}</dt>
                        <dd className="text-right text-term-muted">{shortcut.description}</dd>
                      </div>
                    ))}
                  </dl>
                  <button
                    type="button"
                    onClick={() => runAndClose("/help")}
                    className={cn(
                      "mt-3 flex min-h-touch w-full items-center justify-between rounded-md",
                      "border border-term-surface2 px-2.5 text-xs text-term-fg",
                      "hover:bg-[var(--term-low)]",
                    )}
                  >
                    <span>Full command reference</span>
                    <span className="text-[11px] text-term-muted">/help</span>
                  </button>
                </section>

                <section className="border-t border-term-surface2 pt-4">
                  <h3 className="mb-1.5 px-2.5 text-[11px] text-term-muted">Links</h3>
                  <ul className="space-y-0.5">
                    {SITE_LINKS.map(({ href, label, icon: Icon, external }) => (
                      <li key={href}>
                        <Link
                          href={href}
                          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                          onClick={() => onSelectTab(null)}
                          className={cn(
                            "group flex min-h-touch items-center justify-between gap-2",
                            "rounded-md px-2.5 text-xs text-term-fg",
                            "hover:bg-[var(--term-low)] focus-visible:bg-[var(--term-low)]",
                          )}
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <Icon aria-hidden="true" className="size-3.5 text-term-muted" />
                            {label}
                          </span>
                          <span
                            aria-hidden="true"
                            className="text-[11px] text-term-muted group-hover:text-term-fg"
                          >
                            ↗
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
