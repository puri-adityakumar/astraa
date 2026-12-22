"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { searchShortcut } from "@/lib/web/search-shortcut";
import { CommandMenu } from "@/components/command-menu";
import { LandingNavigation } from "@/components/home/landing-navigation";
import { FloatingNav } from "@/components/ui/floating-navbar";

export function Navigation() {
  const pathname = usePathname();
  return <WebNavigation key={pathname} pathname={pathname} />;
}

function WebNavigation({ pathname }: { pathname: string }) {
  const [launcher, setLauncher] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const action = searchShortcut(event);
      const target = event.target;
      if (!action || !(target instanceof HTMLElement)) return;
      if (!launcher && !target.closest("[data-web-menu]")) {
        if (target.closest('[role="dialog"], [role="alertdialog"]')) return;
        if (pathname.startsWith("/tools/") && target.closest("main")) return;
        if (target.isContentEditable || target.matches("input, textarea, select")) return;
      }

      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return;
      if (!launcher) setLauncher(target);
      else if (action === "toggle") setLauncher(null);
      else document.querySelector<HTMLInputElement>("[cmdk-input]")?.focus();
    };

    window.addEventListener("keydown", handleShortcut, true);
    return () => window.removeEventListener("keydown", handleShortcut, true);
  }, [launcher, pathname]);

  return (
    <>
      {pathname === "/" ? (
        <LandingNavigation onSearch={setLauncher} />
      ) : (
        <FloatingNav onSearch={setLauncher} />
      )}
      {launcher && <CommandMenu launcher={launcher} onClose={() => setLauncher(null)} />}
    </>
  );
}
