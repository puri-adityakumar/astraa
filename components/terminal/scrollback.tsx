import { memo } from "react";

import { isSqlPrompt } from "@/lib/terminal/parse";
import type { PrivateResult, ScrollbackEntry } from "@/lib/terminal/scrollback";
import type { OutputBlock } from "@/lib/terminal/types";
import { cn } from "@/lib/utils";
import { OutputBlocks } from "./output-blocks";

export type { ScrollbackEntry } from "@/lib/terminal/scrollback";

type RunExample = (input: string) => void;

const Entry = memo(function Entry({ input, output, onRun }: {
  input: string;
  output: OutputBlock[];
  onRun: RunExample;
}) {
  return (
    <li className="space-y-2">
      <p className="flex gap-3 font-mono text-sm leading-6">
        <span aria-hidden="true" className="w-3 shrink-0 text-lg text-term-accent">›</span>
        <span className={cn(
          "min-w-0 text-term-fg [overflow-wrap:anywhere]",
          isSqlPrompt(input) ? "whitespace-pre-wrap" : "break-all",
        )}>
          {input}
        </span>
      </p>
      {output.length > 0 && (
        <div className="flex gap-3">
          <span
            aria-hidden="true"
            className="w-3 shrink-0 font-mono text-sm leading-6 text-[var(--term-strong)]"
          >
            ⎿
          </span>
          <div className="min-w-0 flex-1">
            <OutputBlocks blocks={output} onRun={onRun} />
          </div>
        </div>
      )}
    </li>
  );
});

/**
 * The scrollback: one entry per submitted line, echoing
 * `› <input>` followed by the indented output blocks. The list
 * replaces the home view while non-empty; the shell scrolls the column to
 * keep the newest entry visible.
 */
export function Scrollback({ entries, privateResult, onRun }: {
  entries: readonly ScrollbackEntry[];
  privateResult: PrivateResult | null;
  onRun: RunExample;
}) {
  return (
    <ul className={privateResult ? "space-y-6 [@media(max-height:400px)]:space-y-2" : "space-y-6"}>
      {entries.map((entry) => (
        <Entry
          key={entry.id}
          input={entry.input}
          output={entry.id === privateResult?.id ? privateResult.output : entry.output}
          onRun={onRun}
        />
      ))}
    </ul>
  );
}
