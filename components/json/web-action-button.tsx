"use client";

import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type WebActionButtonProps = Pick<
  ComponentProps<typeof Button>, "className" | "disabled" | "onClick"
> & {
  icon: LucideIcon;
  label: string;
};

export function WebActionButton({
  icon: Icon, label, className, disabled, onClick,
}: WebActionButtonProps) {
  const button = (
    <Button
      type="button"
      aria-label={label}
      variant="outline"
      size="icon"
      disabled={disabled}
      onClick={onClick}
      className={cn("min-h-touch min-w-touch", className)}
    >
      <Icon aria-hidden />
    </Button>
  );

  return (
    <Tooltip delayDuration={200}>
      <TooltipTrigger asChild>
        {disabled ? <span className="inline-flex">{button}</span> : button}
      </TooltipTrigger>
      <TooltipContent className="motion-reduce:animate-none">{label}</TooltipContent>
    </Tooltip>
  );
}
