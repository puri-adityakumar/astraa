"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  type ChangeEvent,
  type ClipboardEvent,
  type UIEvent,
} from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/components/ui/use-toast";
import { useRegexTester } from "@/lib/stores/regex-tester";
import type { MatchResult } from "@/lib/regex-tester/types";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";
import { HighlightOverlay } from "./highlight-overlay";
import { FileDropZone } from "./file-drop-zone";
import styles from "./workspace.module.css";

export const MAX_TEST_BYTES = 100 * 1024;

export interface TestStringAreaProps {
  matches: MatchResult[];
  hoveredMatchId: number | null;
  onHoverMatch: (id: number | null) => void;
  onInspect: (id: number) => void;
}

export interface TestStringAreaHandle {
  focus: () => void;
  focusMatch: (id: number, index: number, length: number, preview: boolean) => void;
}

function byteLength(value: string): number {
  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(value).length;
  }
  return value.length;
}

function clipToByteLimit(value: string, limit: number): string {
  if (byteLength(value) <= limit) return value;
  // Binary search for the largest prefix that fits in the byte budget.
  let lo = 0;
  let hi = value.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (byteLength(value.slice(0, mid)) <= limit) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return value.slice(0, lo);
}

export const TestStringArea = forwardRef<
  TestStringAreaHandle,
  TestStringAreaProps
>(function TestStringArea(
  { matches, hoveredMatchId, onHoverMatch, onInspect },
  ref,
) {
  const testString = useRegexTester((s) => s.testString);
  const setTestString = useRegexTester((s) => s.setTestString);
  const { toast } = useToast();

  const workspaceRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const overlayRef = useRef<HTMLPreElement>(null);

  const focusText = useCallback(() => {
    textareaRef.current?.focus({ preventScroll: true });
    workspaceRef.current?.scrollIntoView({ block: "nearest" });
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      focus: focusText,
      focusMatch: (id, index, length, preview) => {
        const ta = textareaRef.current;
        const overlay = overlayRef.current;
        if (!ta) return;
        if (!preview) focusText();
        const offsetInTextarea = (offset: number) =>
          testString === ta.value
            ? offset
            : testString.slice(0, offset).replace(/\r\n?/g, "\n").length;
        if (!preview)
          ta.setSelectionRange(offsetInTextarea(index), offsetInTextarea(index + length));
        if (!overlay) return;
        const mark = overlay.querySelector(`[data-match-id="${id}"]`);
        const firstLine = mark?.getClientRects()[0];
        if (!firstLine) return;
        const offset = firstLine.top - overlay.getBoundingClientRect().top + overlay.scrollTop;
        ta.scrollTop = offset - ta.clientHeight / 3;
        overlay.scrollTop = ta.scrollTop;
      },
    }),
    [focusText, testString],
  );

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLTextAreaElement>) => {
      const next = e.target.value;
      if (byteLength(next) > MAX_TEST_BYTES) {
        const clipped = clipToByteLimit(next, MAX_TEST_BYTES);
        setTestString(clipped);
        toast({
          title: "Test string trimmed",
          description: "Input exceeds the 100 KB limit and was clipped.",
          variant: "destructive",
        });
        return;
      }
      setTestString(next);
    },
    [setTestString, toast],
  );

  const handlePaste = useCallback(
    (e: ClipboardEvent<HTMLTextAreaElement>) => {
      const pasted = e.clipboardData.getData("text");
      if (!pasted) return;

      const target = e.currentTarget;
      const start = target.selectionStart ?? testString.length;
      const end = target.selectionEnd ?? testString.length;
      const next = testString.slice(0, start) + pasted + testString.slice(end);

      if (byteLength(next) > MAX_TEST_BYTES) {
        e.preventDefault();
        const clipped = clipToByteLimit(next, MAX_TEST_BYTES);
        setTestString(clipped);
        toast({
          title: "Paste clipped",
          description: "Pasted content exceeds the 100 KB limit and was trimmed.",
          variant: "destructive",
        });
      }
    },
    [testString, setTestString, toast],
  );

  const handleScroll = useCallback((e: UIEvent<HTMLTextAreaElement>) => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    overlay.scrollTop = e.currentTarget.scrollTop;
    overlay.scrollLeft = e.currentTarget.scrollLeft;
  }, []);

  const handleClear = useCallback(() => {
    setTestString("");
    onHoverMatch(null);
    focusText();
  }, [setTestString, onHoverMatch, focusText]);

  useEffect(() => {
    // Keep overlay scroll aligned when textarea content shrinks below scroll offset.
    const overlay = overlayRef.current;
    const textarea = textareaRef.current;
    if (overlay && textarea) {
      overlay.scrollTop = textarea.scrollTop;
      overlay.scrollLeft = textarea.scrollLeft;
    }
  }, [testString]);

  const clearButton = (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={handleClear}
      disabled={testString.length === 0}
      aria-label="Clear test string"
      className="min-h-touch min-w-touch shrink-0 text-muted-foreground hover:text-destructive"
    >
      <Trash2 className="h-4 w-4" aria-hidden="true" />
    </Button>
  );

  const toolbar = (
    <div className="flex min-w-0 items-center justify-between gap-1 pl-[var(--inset)]">
      <label htmlFor="regex-test-string" className="text-sm font-semibold text-foreground">
        Test string
      </label>
      <div role="group" aria-label="Test string actions" className="flex items-center">
        <CopyButton
          text={testString}
          label="test string"
          tooltip
          className="border-0 bg-transparent text-muted-foreground"
        />
        <Tooltip delayDuration={150}>
          <TooltipTrigger asChild>
            {testString.length === 0 ? (
              <span className="inline-flex">{clearButton}</span>
            ) : (
              clearButton
            )}
          </TooltipTrigger>
          <TooltipContent>Clear test string</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );

  return (
    <div ref={workspaceRef} className="min-w-0 scroll-mt-24">
      <FileDropZone
        toolbar={toolbar}
        onText={(text) => {
          setTestString(clipToByteLimit(text, MAX_TEST_BYTES));
          onHoverMatch(null);
          focusText();
        }}
      >
        <HighlightOverlay
          ref={overlayRef}
          text={testString}
          matches={matches}
          hoveredMatchId={hoveredMatchId}
          className="rounded-none px-[var(--inset)]"
        />
        <Textarea
          id="regex-test-string"
          ref={textareaRef}
          value={testString}
          onChange={handleChange}
          onPaste={handlePaste}
          onScroll={handleScroll}
          onSelect={({ currentTarget }) => {
            let start = currentTarget.selectionStart;
            if (currentTarget.value !== testString) {
              for (let i = 0; i < start; i++) {
                if (testString[i] === "\r" && testString[i + 1] === "\n") start++;
              }
            }
            const id = matches.findIndex(
              ({ index, length }) =>
                start >= index && (start < index + length || (length === 0 && start === index)),
            );
            if (id >= 0) onInspect(id);
          }}
          placeholder="Paste or type the text you want to test against."
          aria-label="Test string"
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
          className={cn(
            styles.editor,
            "relative block scroll-mt-24 resize-y rounded-none border-transparent",
            "bg-transparent px-[var(--inset)] text-transparent caret-foreground",
            "focus-visible:ring-inset focus-visible:ring-offset-0",
            "font-mono text-sm leading-relaxed [scrollbar-gutter:stable]",
          )}
        />
      </FileDropZone>
    </div>
  );
});
