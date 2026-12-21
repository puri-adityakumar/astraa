import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { CodeEditor } from "./code-editor";
import type { CodeEditing } from "./code-editor";
import type { HighlightResult } from "@/lib/snippet-generator/types";
import styles from "./code-editor.module.css";

type Props = {
  code: string;
  result: HighlightResult | null;
  palette: HighlightResult | null;
  fontFamily: string;
  fontSize: number;
  lineNumbers: boolean;
  editing: CodeEditing | undefined;
};

export function CodePreview({
  code, result, palette, fontFamily, fontSize, lineNumbers, editing,
}: Props) {
  const foreground = palette?.fg ?? "#e6edf3";
  const lines = code.split("\n");

  return (
    <div
      className="font-mono transition-none"
      style={{
        fontFamily: fontFamily === "Geist Mono" ? "var(--font-geist-mono), monospace"
          : `"${fontFamily}", monospace`,
        fontSize,
        lineHeight: 1.5,
        padding: "var(--snippet-padding)",
        background: palette?.bg ?? "#0d1117",
        color: foreground,
        "--snippet-foreground": foreground,
      } as CSSProperties}
    >
      <div
        data-snippet-code-text=""
        className={cn(
          "relative min-h-11 min-w-[12ch]",
          lineNumbers && "ml-[5ch]",
        )}
        style={editing?.wrap
          ? { maxWidth: lineNumbers ? "calc(var(--snippet-line-width) - 5ch)"
            : "var(--snippet-line-width)" }
          : undefined}
      >
        <pre
          aria-hidden={editing ? true : undefined}
          dir="ltr"
          className={cn(styles.text, editing?.wrap && styles.wrap, "pointer-events-none")}
        >
          {lines.map((line, index) => {
            const tokens = result?.lines[index];
            return (
              <span key={index} className="relative block min-h-[1.5em]">
                {lineNumbers && (
                  <span
                    aria-hidden
                    className="absolute -left-[5ch] w-[4ch] text-right opacity-55"
                  >
                    {index + 1}
                  </span>
                )}
                {tokens ? tokens.map((token, i) => (
                  <span key={i} style={{ color: token.color }}>{token.content}</span>
                )) : line}
              </span>
            );
          })}
        </pre>
        {editing && <CodeEditor {...editing} />}
      </div>
    </div>
  );
}
