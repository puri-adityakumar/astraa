"use client";

import { Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FLAVOUR_TERMINAL, serializeFlavourCookie } from "@/lib/terminal/cookies";
import { isTerminalCapablePath } from "@/lib/terminal/flavour";

/**
 * Switch to the terminal flavour: persist the cookie, then reload the page
 * when the current URL is one the terminal serves (home, /tools or a
 * registered tool) — otherwise full-load the home page, the terminal's
 * entry point.
 */
export function switchToTerminalFlavour(): void {
  document.cookie = serializeFlavourCookie(FLAVOUR_TERMINAL);
  if (isTerminalCapablePath(window.location.pathname)) {
    window.location.reload();
  } else {
    window.location.assign("/");
  }
}

interface TryTerminalButtonProps {
  className?: string;
  compact?: boolean;
}

export function TryTerminalButton({ className, compact = false }: TryTerminalButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size={compact ? "icon" : "sm"}
      onClick={switchToTerminalFlavour}
      className={className}
      title="Switch to Terminal"
    >
      <Terminal className="h-4 w-4" aria-hidden="true" />
      <span className={compact ? "sr-only" : undefined}>Switch to Terminal</span>
    </Button>
  );
}
