"use client";

import Link from "next/link";
import { Compass, Github, Keyboard, Monitor, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { GITHUB_REPO_URL } from "@/lib/web/github";
import { switchToLegacyFlavour } from "./flavour-switch";
import { SponsorSlot } from "./sponsor-slot";
import { ThemeTrigger } from "./theme-picker";

const SITE_LINKS = [
  { href: "/explore", label: "Explore", icon: Compass, external: false },
  { href: GITHUB_REPO_URL, label: "GitHub", icon: Github, external: true },
  { href: "/privacy", label: "Privacy", icon: Shield, external: false },
] as const;

const ICON_CLASS =
  "flex min-h-touch min-w-touch items-center justify-center rounded-md " +
  "text-term-muted hover:bg-term-surface2 hover:text-term-fg " +
  "focus-visible:bg-term-surface2 focus-visible:text-term-fg";

interface SiteIconsProps {
  onHelp: () => void;
  onNavigate?: () => void;
}

export function WebSwitch() {
  return (
    <button
      type="button"
      onClick={switchToLegacyFlavour}
      className={cn(ICON_CLASS, "w-full gap-2 font-mono text-xs")}
    >
      <Monitor aria-hidden="true" className="size-4" />
      Switch to Web
    </button>
  );
}

export function SiteIcons({ onNavigate, onHelp }: SiteIconsProps) {
  return (
    <nav aria-label="Site" className="flex items-center justify-between gap-1">
      {SITE_LINKS.map(({ href, label, icon: Icon, external }) => (
        <Link
          key={href}
          href={href}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          aria-label={label}
          title={label}
          onClick={() => onNavigate?.()}
          className={ICON_CLASS}
        >
          <Icon aria-hidden="true" className="h-4 w-4" />
        </Link>
      ))}
      <button
        type="button"
        aria-label="Command help"
        title="Command help"
        onClick={onHelp}
        className={ICON_CLASS}
      >
        <Keyboard aria-hidden="true" className="size-4" />
      </button>
    </nav>
  );
}

interface LeftRailProps {
  inert: boolean;
  pickerOpen: boolean;
  onPickerOpen: () => void;
  onHome: () => void;
  onHelp: () => void;
}

export function LeftRail({ inert, pickerOpen, onPickerOpen, onHome, onHelp }: LeftRailProps) {
  return (
    <aside
      aria-label="Astraa"
      inert={inert}
      className={cn(
        "hidden w-56 shrink-0 flex-col bg-term-surface",
        "border-r border-term-surface2 md:flex",
      )}
    >
      <div className="px-5 py-6">
        <h1
          aria-label="Astraa"
          className="select-none whitespace-nowrap font-pixel text-xl text-term-fg"
        >
          <button
            type="button"
            aria-label="Astraa home"
            className="-my-2 flex min-h-touch items-center"
            onClick={onHome}
          >
            astraa
          </button>
        </h1>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
        <SponsorSlot />
        <h2 className="mb-2 mt-6 font-mono text-xs text-term-muted">Flavour</h2>
        <ThemeTrigger open={pickerOpen} onOpen={onPickerOpen} />
        <div className="mt-2">
          <WebSwitch />
        </div>
      </div>
      <div className="border-t border-term-surface2 px-4 py-3">
        <SiteIcons onHelp={onHelp} />
      </div>
    </aside>
  );
}
