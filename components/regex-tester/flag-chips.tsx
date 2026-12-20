"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useRegexTester } from "@/lib/stores/regex-tester";
import type { RegexFlag } from "@/lib/regex-tester/types";
import { cn } from "@/lib/utils";

type FlagInfo = {
  flag: RegexFlag;
  label: string;
  description: string;
};

const FLAGS: FlagInfo[] = [
  { flag: "g", label: "Global", description: "Global — find all matches" },
  { flag: "i", label: "Ignore case", description: "Ignore case" },
  { flag: "m", label: "Multiline", description: "Multiline — ^ and $ match line breaks" },
  { flag: "s", label: "Dotall", description: "Dotall — . matches newlines" },
  { flag: "u", label: "Unicode", description: "Unicode — full Unicode support" },
  { flag: "y", label: "Sticky", description: "Sticky — match from lastIndex only" },
];

export function FlagChips({ expanded = false }: { expanded?: boolean }) {
  const flags = useRegexTester((s) => s.flags);
  const toggleFlag = useRegexTester((s) => s.toggleFlag);

  return (
    <div
      role="group"
      aria-label="Regex flags"
      className={cn(
        "rounded-md bg-muted p-0.5",
        expanded ? "grid grid-cols-2 gap-1" : "flex flex-wrap",
      )}
    >
      {FLAGS.map(({ flag, label, description }) => {
        const active = flags.includes(flag);
        const chip = (
          <button
            key={flag}
            type="button"
            onClick={() => toggleFlag(flag)}
            aria-pressed={active}
            aria-label={`${description} (flag ${flag})`}
            className={cn(
              "inline-flex min-h-touch min-w-touch flex-1 items-center justify-center",
              "rounded-[5px] font-mono !text-sm font-medium",
              "transition-colors focus-visible:outline-none focus-visible:ring-2",
              "focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background",
              expanded && "justify-start gap-2 px-2",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-background hover:text-foreground",
            )}
          >
            {flag}
            {expanded && <span className="font-sans text-xs">{label}</span>}
          </button>
        );
        if (expanded) return chip;
        return (
          <Tooltip key={flag} delayDuration={150}>
            <TooltipTrigger asChild>{chip}</TooltipTrigger>
            <TooltipContent side="bottom">{description}</TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}
