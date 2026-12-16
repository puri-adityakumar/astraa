import { cn } from "@/lib/utils";

export type StudioVariant = "page" | "panel";

export function studioControl(variant: StudioVariant, primary = false): string {
  return cn(
    "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 px-3 text-sm font-medium",
    "focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50",
    variant === "panel"
      ? cn(
        "border border-term-border text-term-fg focus-visible:outline-term-accent",
        primary && "border-term-accent text-term-accent",
        "enabled:hover:bg-term-surface",
      )
      : cn(
        "rounded-md border border-input bg-background focus-visible:outline-primary",
        primary ? "border-primary bg-primary text-primary-foreground" : "enabled:hover:bg-muted",
      ),
  );
}

export function studioField(variant: StudioVariant): string {
  return cn(
    "min-h-11 min-w-0 border px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2",
    variant === "panel"
      ? "border-term-border bg-term-bg text-term-fg focus-visible:outline-term-accent"
      : "rounded-md border-input bg-background focus-visible:outline-primary",
  );
}

export function studioMuted(variant: StudioVariant): string {
  return variant === "panel" ? "text-term-muted" : "text-muted-foreground";
}
