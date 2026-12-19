"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import Link from "next/link";
import {
  Check,
  CircleHelp,
  Compass,
  Gamepad2,
  Github,
  LayoutGrid,
  Monitor,
  Shield,
  X,
} from "lucide-react";
import { useReducedMotion } from "@/lib/animations/hooks";
import { games } from "@/lib/games";
import { toolCategories } from "@/lib/tools";
import { browserCommand } from "@/lib/terminal/commands/browser";
import { DEFAULT_TERM_THEME, TERM_THEME_AUTO, type TermTheme } from "@/lib/terminal/cookies";
import { gameRows } from "@/lib/terminal/game-rows";
import { getCommands } from "@/lib/terminal/registry";
import { commandsInCategory } from "@/lib/terminal/rows";
import { TERMINAL_SHORTCUTS } from "@/lib/terminal/shortcuts";
import { getScheme, SCHEMES, themeName } from "@/lib/terminal/themes";
import { isCommandOnly, type TerminalCommand, type ToolSlug } from "@/lib/terminal/types";
import { cn } from "@/lib/utils";
import { DitherSweep } from "./dither-sweep";
import { switchToLegacyFlavour } from "./flavour-switch";
import { useTerminalTheme } from "./terminal-theme";
import { toolShortName } from "./tool-names";

export type TrayTab = "tools" | "games" | "theme" | "help";

interface RightTrayProps {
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
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/contribute", label: "Contribute", icon: Github },
  { href: "/privacy", label: "Privacy", icon: Shield },
] as const;

const PANEL_TITLES: Record<TrayTab, string> = {
  tools: "Tools",
  games: "Games",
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

/**
 * Slim right-edge icon tray (collapsed by default) paired with a slide-open
 * panel for Tools, Games, Theme switching, and Help/Shortcuts.
 */
export function RightTray({
  activeTab,
  activeSlug,
  onSelectTab,
  onRun,
}: RightTrayProps) {
  const { theme, setPreview } = useTerminalTheme();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const tabButtonRefs = useRef<Partial<Record<TrayTab, HTMLButtonElement | null>>>({});
  const groupedTools = useMemo(() => groupToolsByCategory(), []);
  const gameEntries = useMemo(() => gameRows(games), []);

  const toggleTab = (tab: TrayTab) => {
    setPreview(null);
    onSelectTab(activeTab === tab ? null : tab);
  };

  const closePanel = () => {
    const returnTab = activeTab;
    setPreview(null);
    onSelectTab(null);
    if (returnTab) {
      window.requestAnimationFrame(() => {
        tabButtonRefs.current[returnTab]?.focus();
      });
    }
  };

  const runAndClose = (input: string) => {
    setPreview(null);
    onSelectTab(null);
    onRun(input);
  };

  // Clear live theme preview whenever the Theme tab closes.
  useEffect(() => {
    if (activeTab !== "theme") setPreview(null);
  }, [activeTab, setPreview]);

  // Escape dismisses the open tray panel.
  useEffect(() => {
    if (activeTab === null) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setPreview(null);
      const returnTab = activeTab;
      onSelectTab(null);
      window.requestAnimationFrame(() => {
        tabButtonRefs.current[returnTab]?.focus();
      });
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [activeTab, onSelectTab, setPreview]);


  const trayButtonClass = (active: boolean) =>
    cn(
      "term-tray-btn relative flex min-h-touch min-w-touch items-center justify-center",
      "rounded-lg transition-colors",
      active
        ? "bg-[var(--term-soft)] text-[var(--term-strong)]"
        : "text-term-muted hover:bg-[var(--term-low)] hover:text-term-fg",
    );

  return (
    <>
      {activeTab !== null && (
        <button
          type="button"
          aria-label="Close side panel"
          tabIndex={-1}
          onClick={closePanel}
          className="fixed inset-0 z-40 bg-black/55 md:hidden"
        />
      )}

      {activeTab !== null && (
        <aside
          id="term-tray-panel"
          aria-label={PANEL_TITLES[activeTab]}
          className={cn(
            "flex min-h-0 flex-col border-l border-term-surface2 bg-term-surface",
            "fixed inset-y-0 right-[52px] z-50 w-[280px] max-w-[calc(100vw-52px)]",
            "md:static md:z-auto md:w-[280px] md:shrink-0",
          )}
        >
          <div
            className={cn(
              "flex h-14 shrink-0 items-center justify-between pl-4 pr-2",
              "border-b border-term-surface2",
            )}
          >
            <h2 className="font-mono text-xs font-medium tracking-wide text-term-fg">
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

          <div className="term-tray-scroll min-h-0 flex-1 overflow-y-auto px-3 py-4">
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

            {activeTab === "games" && (
              <nav aria-label="Games">
                <p className="mb-2.5 px-2.5 font-mono text-[11px] text-term-muted">
                  Opens in Web UI ↗
                </p>
                <ul className="space-y-0.5">
                  {gameEntries.map((game) => (
                    <li key={game.path}>
                      {game.comingSoon ? (
                        <div
                          className={cn(
                            "flex min-h-touch items-center justify-between gap-2 px-2.5",
                            "font-mono text-xs text-term-muted",
                          )}
                        >
                          <span>{game.name}</span>
                          <span className="text-[11px]">soon</span>
                        </div>
                      ) : (
                        <Link
                          href={game.path}
                          onClick={() => onSelectTab(null)}
                          className={cn(
                            "group flex min-h-touch items-center justify-between gap-2",
                            "rounded-md px-2.5 font-mono text-xs text-term-fg",
                            "hover:bg-[var(--term-low)] focus-visible:bg-[var(--term-low)]",
                          )}
                        >
                          <span>{game.name}</span>
                          <span
                            aria-hidden="true"
                            className="text-[11px] text-term-muted group-hover:text-term-fg"
                          >
                            ↗
                          </span>
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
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
                    {SITE_LINKS.map(({ href, label, icon: Icon }) => (
                      <li key={href}>
                        <Link
                          href={href}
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
        </aside>
      )}

      <aside
        aria-label="Workspace tray"
        className={cn(
          "relative z-50 flex w-[52px] shrink-0 flex-col items-center py-2.5",
          "border-l border-term-surface2 bg-term-surface",
        )}
      >
        <div className="flex flex-col items-center gap-1">
          <button
            ref={(el) => {
              tabButtonRefs.current.tools = el;
            }}
            type="button"
            aria-label="Tools"
            aria-expanded={activeTab === "tools"}
            aria-controls={activeTab === "tools" ? "term-tray-panel" : undefined}
            data-tip="Tools (⌘B)"
            onClick={() => toggleTab("tools")}
            className={trayButtonClass(activeTab === "tools")}
          >
            <LayoutGrid aria-hidden="true" className="size-[18px]" />
          </button>

          <button
            ref={(el) => {
              tabButtonRefs.current.games = el;
            }}
            type="button"
            aria-label="Games"
            aria-expanded={activeTab === "games"}
            aria-controls={activeTab === "games" ? "term-tray-panel" : undefined}
            data-tip="Games"
            onClick={() => toggleTab("games")}
            className={trayButtonClass(activeTab === "games")}
          >
            <Gamepad2 aria-hidden="true" className="size-[18px]" />
          </button>

          <button
            ref={(el) => {
              tabButtonRefs.current.help = el;
            }}
            type="button"
            aria-label="Help and shortcuts"
            aria-expanded={activeTab === "help"}
            aria-controls={activeTab === "help" ? "term-tray-panel" : undefined}
            data-tip="Help & shortcuts"
            onClick={() => toggleTab("help")}
            className={trayButtonClass(activeTab === "help")}
          >
            <CircleHelp aria-hidden="true" className="size-[18px]" />
          </button>
        </div>

        <div className="flex-1" />

        <div className="flex flex-col items-center gap-1">
          <button
            ref={(el) => {
              tabButtonRefs.current.theme = el;
            }}
            type="button"
            aria-label={`Theme: ${themeName(theme)}`}
            aria-expanded={activeTab === "theme"}
            aria-controls={activeTab === "theme" ? "term-tray-panel" : undefined}
            data-tip={`Theme: ${themeName(theme)}`}
            onClick={() => toggleTab("theme")}
            className={trayButtonClass(activeTab === "theme")}
          >
            <span
              aria-hidden="true"
              className={cn(
                "size-4 rounded-full bg-term-accent",
                "ring-2 ring-term-surface outline outline-1 outline-[var(--term-rim)]",
              )}
            />
          </button>

          <span aria-hidden="true" className="my-1 h-px w-6 bg-term-surface2" />

          <button
            type="button"
            aria-label="Switch to Web UI"
            data-tip="Switch to Web UI ↗"
            onClick={switchToLegacyFlavour}
            className={trayButtonClass(false)}
          >
            <Monitor aria-hidden="true" className="size-[18px]" />
          </button>
        </div>
      </aside>
    </>
  );
}
