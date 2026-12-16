import { Fragment } from "react";
import type { HighlightResult } from "@/lib/snippet-generator/types";

export function CodeTokens({ lines }: { lines: HighlightResult["lines"] }) {
  return lines.map((line, index) => (
    <Fragment key={index}>
      {index > 0 && "\n"}
      {line.map((token, i) => (
        <span key={i} style={token.color ? { color: token.color } : undefined}>
          {token.content}
        </span>
      ))}
    </Fragment>
  ));
}

type Props = {
  code: string;
  result: HighlightResult | null;
  palette: HighlightResult | null;
  fontFamily: string;
  fontSize: number;
  lineNumbers: boolean;
};

export function CodePreview({
  code, result, palette, fontFamily, fontSize, lineNumbers,
}: Props) {
  return (
    <div
      className="flex font-mono"
      style={{
        fontFamily: `${fontFamily}, monospace`,
        fontSize,
        lineHeight: 1.5,
        padding: "var(--snippet-padding)",
        background: palette?.bg ?? "#0d1117",
        color: palette?.fg ?? "#e6edf3",
      }}
    >
      {lineNumbers && (
        <pre aria-hidden className="m-0 mr-2 w-12 shrink-0 text-right text-zinc-500 [font:inherit]">
          {code.split("\n").map((_, i) => i + 1).join("\n")}
        </pre>
      )}
      <pre className="m-0 whitespace-pre [font:inherit]">
        {result ? <CodeTokens lines={result.lines} /> : code}
        {"\n"}
      </pre>
    </div>
  );
}
