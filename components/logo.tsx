import Link from "next/link";

import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  compact?: boolean;
}

export function Logo({ className, compact = false }: LogoProps) {
  return (
    <Link
      href="/"
      aria-label="Astraa home"
      className={cn(
        "inline-flex shrink-0 items-center whitespace-nowrap rounded-md focus-visible:outline",
        compact ? "gap-[5px]" : "gap-2",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "bg-[#1b3098] bg-[url('/assets/foldout/mark.svg')]",
          "bg-[length:75%] bg-center bg-no-repeat",
          "dark:ring-1 dark:ring-inset dark:ring-[#3c55bd]",
          compact ? "size-6 rounded-[6px]" : "size-8 rounded-md",
        )}
      />
      <span
        className={cn(
          "font-logo text-foreground",
          compact ? "flex items-center text-lg" : "text-2xl font-semibold",
          className,
        )}
      >
        astraa
        <span
          className={cn("ml-1 font-mono text-muted-foreground", compact ? "text-xs" : "text-sm")}
        >
          अस्त्र
        </span>
      </span>
    </Link>
  );
}
