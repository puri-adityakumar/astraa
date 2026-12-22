import { cn } from "@/lib/utils";

/** Page gutter shared by every landing section; matches the header's width. */
export const GUTTER = "mx-auto w-full max-w-7xl px-4 md:px-6";

const PRESS = cn(
  "inline-flex min-h-touch items-center justify-center gap-2 rounded-lg px-5 py-3",
  "text-base font-semibold leading-6 focus-visible:outline",
  "motion-safe:transition-[transform,box-shadow,background-color]",
);

export const PRIMARY_ACTION = cn(
  PRESS,
  "bg-[#1b3098] text-white shadow-[0_4px_0_#111d50] hover:bg-[#233fbb]",
  "active:translate-y-1 active:shadow-none",
  "dark:bg-[#2b48c4] dark:shadow-[0_4px_0_#16277a] dark:hover:bg-[#3758de]",
);

export const SECONDARY_ACTION = cn(
  PRESS,
  "border border-border bg-card/70 px-4 text-sm text-foreground hover:bg-muted",
);
