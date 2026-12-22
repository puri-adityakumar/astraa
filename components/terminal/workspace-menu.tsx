import { themeName } from "@/lib/terminal/themes";
import { switchToLegacyFlavour } from "./flavour-switch";
import { useTerminalTheme } from "./terminal-theme";

const ICONS = {
  menu: "M0 0h2v2H0z M4 0h2v2H4z M8 0h2v2H8z M0 4h2v2H0z M4 4h2v2H4z " +
    "M8 4h2v2H8z M0 8h2v2H0z M4 8h2v2H4z M8 8h2v2H8z",
  tools: "M0 0h4v4H0z M1 1v2h2V1z M6 0h4v4H6z M7 1v2h2V1z " +
    "M0 6h4v4H0z M1 7v2h2V7z M6 6h4v4H6z",
  help: "M2 0h6v1h1v3H8v1H6v1H5v1H3V5h1V4h2V3h1V1H3v2H1V1h1z M3 8h2v2H3z",
  theme: "M3 0h4v1h1v1h1v1h1v4H9v1H8v1H7v1H3V9H2V8H1V7H0V3h1V2h1V1h1z " +
    "M3 1h1v1H3z M5 1h1v1H5z M2 2h1v1H2z M4 2h1v1H4z M6 2h1v1H6z " +
    "M1 3h1v1H1z M3 3h1v1H3z M5 3h1v1H5z M2 4h1v1H2z M4 4h1v1H4z " +
    "M1 5h1v1H1z M3 5h1v1H3z M2 6h1v1H2z M1 7h1v1H1z",
  web: "M0 0h10v7H6v2h2v1H2V9h2V7H0z M1 2v4h8V2z",
};

const ACTIONS = [
  { id: "tools", label: "Tools", hint: "/tools" },
  { id: "help", label: "Help", hint: "?" },
  { id: "theme", label: "Theme", hint: null },
  { id: "web", label: "Switch to Web", hint: "/legacy" },
] as const;

export type TrayTab = Exclude<keyof typeof ICONS, "web">;

function PixelIcon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 10 10"
      className="size-5 shrink-0 fill-current text-term-accent"
      shapeRendering="crispEdges"
    >
      <path fillRule="evenodd" d={ICONS[name]} />
    </svg>
  );
}

export function WorkspaceLauncher({ open, onClick }: { open: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      id="term-launcher"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open ? "term-tray-panel" : undefined}
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true });
        onClick();
      }}
      className="flex min-h-touch shrink-0 items-center gap-2 rounded px-2.5
        text-[13px] text-term-fg"
    >
      <PixelIcon name="menu" />
      Menu
    </button>
  );
}

export function WorkspaceMenu({ onSelect }: { onSelect: (tab: TrayTab) => void }) {
  const { theme } = useTerminalTheme();
  return (
    <div className="term-actions font-mono">
      {ACTIONS.map(({ id, label, hint }) => (
        <button
          key={id}
          type="button"
          aria-label={label}
          className="flex w-full items-center rounded px-3 hover:bg-[var(--term-soft)]
            focus-visible:bg-[var(--term-soft)]"
          onClick={() => id === "web" ? switchToLegacyFlavour() : onSelect(id)}
        >
          <PixelIcon name={id} />
          {label}
          <span className="ml-auto flex items-center gap-1.5 text-xs text-term-muted">
            {id === "theme" && <span className="size-2 bg-term-accent" />}
            {hint ?? themeName(theme)}
          </span>
        </button>
      ))}
    </div>
  );
}
