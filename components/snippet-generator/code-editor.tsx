"use client";

import { useCallback, useLayoutEffect, useRef } from "react";
import type { ChangeEvent, CSSProperties } from "react";
import { CodeTokens } from "./code-preview";
import { useToast } from "@/components/ui/use-toast";
import { validateCodeLength } from "@/lib/snippet-generator/validators";
import { cn } from "@/lib/utils";
import type { FontConfig, HighlightResult } from "@/lib/snippet-generator/types";
import styles from "./code-editor.module.css";

type Props = {
  id: string;
  descriptionId: string;
  code: string;
  result: HighlightResult | null;
  palette: HighlightResult | null;
  font: FontConfig;
  wrap: boolean;
  compact: boolean;
  onChange: (code: string) => void;
};

export function CodeEditor({
  id, descriptionId, code, result, palette, font, wrap, compact, onChange,
}: Props) {
  const input = useRef<HTMLTextAreaElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const mirror = useRef<HTMLPreElement>(null);
  const { toast } = useToast();

  const syncScroll = useCallback(() => {
    if (!input.current || !mirror.current) return;
    const { scrollLeft, scrollTop } = input.current;
    mirror.current.style.transform = `translate(${-scrollLeft}px, ${-scrollTop}px)`;
  }, []);

  const syncViewport = useCallback(() => {
    if (!input.current || !viewport.current) return;
    viewport.current.style.width = `${input.current.clientWidth}px`;
    viewport.current.style.height = `${input.current.clientHeight}px`;
    syncScroll();
  }, [syncScroll]);

  useLayoutEffect(() => {
    syncViewport();
  }, [code, wrap, font, syncViewport]);

  useLayoutEffect(() => {
    if (!input.current) return;
    const observer = new ResizeObserver(syncViewport);
    observer.observe(input.current);
    return () => observer.disconnect();
  }, [syncViewport]);

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const next = event.currentTarget.value;
    if (!validateCodeLength(next).ok) {
      toast({
        title: "Code too large",
        description: "Maximum 100 KB.",
        variant: "destructive",
      });
      return;
    }
    onChange(next);
  };

  return (
    <div
      className={cn(
        styles.editor,
        "relative overflow-hidden rounded-md border border-border",
        "focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring",
        compact ? "h-[clamp(7.5rem,30dvh,13rem)]" : "h-[clamp(9rem,26dvh,14rem)]",
      )}
      style={{
        fontFamily: `${font.family}, monospace`,
        "--snippet-font-size": `${font.size}px`,
        lineHeight: 1.5,
        background: palette?.bg ?? "#0d1117",
        color: palette?.fg ?? "#e6edf3",
        "--snippet-foreground": palette?.fg ?? "#e6edf3",
      } as CSSProperties}
    >
      <div ref={viewport} className={styles.viewport} aria-hidden="true">
        <pre ref={mirror} dir="ltr" className={cn(styles.mirror, wrap && styles.wrap)}>
          {result ? <CodeTokens lines={result.lines} /> : code}
          {"\n"}
        </pre>
      </div>
      <textarea
        id={id}
        ref={input}
        value={code}
        dir="ltr"
        wrap={wrap ? "soft" : "off"}
        onChange={handleChange}
        onScroll={syncScroll}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        aria-describedby={descriptionId}
        className={cn(styles.input, wrap && styles.wrap, "outline-none")}
      />
    </div>
  );
}
