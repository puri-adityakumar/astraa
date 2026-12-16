"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { PopoverContent } from "@/components/ui/popover";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("resize", onChange);
  window.visualViewport?.addEventListener("resize", onChange);
  return () => {
    window.removeEventListener("resize", onChange);
    window.visualViewport?.removeEventListener("resize", onChange);
  };
}

function useSidePlacement(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.innerWidth >= 500 && (window.visualViewport?.height ?? window.innerHeight) <= 500,
    () => false,
  );
}

export function TreePopoverContent({ children }: { children: ReactNode }) {
  const landscape = useSidePlacement();
  return (
    <PopoverContent
      side={landscape ? "left" : "bottom"}
      sticky="always"
      collisionPadding={8}
      className="grid max-h-[var(--radix-popover-content-available-height)] w-72 gap-3
        overflow-y-auto overscroll-contain font-mono text-xs"
    >
      {children}
    </PopoverContent>
  );
}
