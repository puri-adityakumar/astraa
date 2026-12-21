"use client";

import { useRef, useState, type ReactElement } from "react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/**
 * Tooltip for icon-only buttons. It opens on hover or keyboard focus only, so focus that
 * moves programmatically (dialogs, full screen, drawers) doesn't pop a stray label.
 */
export function IconTip({ label, children }: { label: string; children: ReactElement }) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);

  return (
    <Tooltip
      delayDuration={300}
      open={open}
      onOpenChange={(next) => {
        const el = triggerRef.current;
        if (next && el && !el.matches(":hover, :focus-visible")) return;
        setOpen(next);
      }}
    >
      <TooltipTrigger asChild ref={triggerRef}>
        {children}
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6} className="px-2 py-1 text-xs">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
