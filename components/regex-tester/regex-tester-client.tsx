"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ToolWorkspaceHeading } from "@/components/ui/tool-workspace-heading";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import {
  fadeInUp,
  staggerContainer,
  staggerItem,
} from "@/lib/animations/variants";
import { useReducedMotion } from "@/lib/animations/hooks";
import { PatternRow } from "./pattern-row";
import type { PatternHighlightInputHandle } from "./pattern-highlight-input";
import { TestStringArea, type TestStringAreaHandle } from "./test-string-area";
import { MatchesPanel } from "./matches-panel";
import { ReplacePanel } from "./replace-panel";
import { ReferencePanel } from "./reference-panel";
import { ReferenceSheet } from "./reference-sheet";
import { StatusFooter } from "./status-footer";
import { SnippetCardExport } from "./snippet-card-export";
import { useRegexTester, type RegexTesterState } from "@/lib/stores/regex-tester";
import { compileRegex } from "@/lib/regex-tester/compile";
import { STARTERS } from "@/lib/regex-tester/starters";
import {
  decodeState, draftFragment, encodeState, isDraftFragment, type UrlState,
} from "@/lib/regex-tester/url-state";
import { debounce } from "@/lib/regex-tester/debounce";
import { runMatchesSafe, type SafeMatchResult } from "@/lib/regex-tester/redos-client";
import { useRegexWorker } from "./use-regex-worker";
import { useToolSettings } from "@/lib/stores/tool-settings";
import { copyToClipboard } from "@/lib/clipboard";

const TEST_BYTE_CAP = 100 * 1024;
const DEBOUNCE_MS = 150;
const EMAIL_STARTER = STARTERS.find((starter) => starter.id === "email");
const EMPTY_MATCH_RESULT: SafeMatchResult = {
  results: [],
  elapsedMs: 0,
  capped: false,
  timedOut: false,
  hardTimeout: false,
};

type RegexTesterVariant = "page" | "panel";

interface RegexTesterClientProps {
  /** "panel" drops the page container and heading for terminal panels. */
  variant?: RegexTesterVariant;
}

export function RegexTesterClient({ variant = "page" }: RegexTesterClientProps) {
  const compact = variant === "panel";
  const pattern = useRegexTester((s) => s.pattern);
  const flags = useRegexTester((s) => s.flags);
  const testString = useRegexTester((s) => s.testString);
  const replacement = useRegexTester((s) => s.replacement);
  const setPattern = useRegexTester((s) => s.setPattern);
  const setFlags = useRegexTester((s) => s.setFlags);

  const { toast } = useToast();

  const [hoveredMatchId, setHoveredMatchId] = useState<number | null>(null);
  const testStringRef = useRef<TestStringAreaHandle>(null);
  const patternInputRef = useRef<PatternHighlightInputHandle>(null);

  const handleInsertAtCaret = useCallback(
    (text: string) => {
      if (patternInputRef.current) {
        patternInputRef.current.insertAtCaret(text);
        return;
      }
      setPattern(pattern + text);
    },
    [pattern, setPattern],
  );

  useEffect(() => {
    const editorPath = window.location.pathname;
    const persistence = useRegexTester.persist;
    let applyingFragment = false;
    const urlState = ({ pattern, flags, testString, replacement }: RegexTesterState): UrlState =>
      ({ pattern, flags, test: testString, replacement });
    const replaceFragment = (hash: string) => {
      const { location, history } = window;
      if (location.hash === hash) return;
      history.replaceState(
        { ...history.state, astraaRegexDraft: !!hash },
        "",
        location.pathname + location.search + hash,
      );
    };
    const sync = debounce((draft: UrlState, sourceUrl: string) => {
      if (window.location.href === sourceUrl) replaceFragment(draftFragment(draft));
    }, DEBOUNCE_MS);
    const applyFragment = () => {
      sync.cancel();
      if (!persistence.hasHydrated() || window.location.pathname !== editorPath) return;
      const draft = useRegexTester.getState();
      const state = urlState(draft);
      if (isDraftFragment(window.location.hash, state, window.history.state?.astraaRegexDraft)) {
        replaceFragment(draftFragment(state));
        return;
      }
      const shared = decodeState(window.location.hash);
      if (!shared) return;
      applyingFragment = true;
      if (shared.pattern !== undefined) draft.setPattern(shared.pattern);
      if (shared.flags !== undefined) draft.setFlags(shared.flags);
      if (shared.test !== undefined) draft.setTestString(shared.test);
      if (shared.replacement !== undefined) draft.setReplacement(shared.replacement);
      applyingFragment = false;
    };
    const stopHydration = persistence.onFinishHydration(applyFragment);
    const stopSync = useRegexTester.subscribe((draft, previous) => {
      if (applyingFragment || !persistence.hasHydrated()) return;
      if (window.location.pathname !== editorPath) return;
      if (draft.pattern !== previous.pattern || draft.flags !== previous.flags
        || draft.testString !== previous.testString || draft.replacement !== previous.replacement) {
        replaceFragment("");
        sync(urlState(draft), window.location.href);
      }
    });
    window.addEventListener("hashchange", applyFragment);
    if (persistence.hasHydrated()) applyFragment();
    return () => {
      sync.cancel();
      stopHydration();
      stopSync();
      window.removeEventListener("hashchange", applyFragment);
    };
  }, []);

  useEffect(() => {
    useToolSettings.getState().updateToolUsage("regex-tester");
  }, []);

  const compileResult = useMemo(
    () => compileRegex(pattern, flags),
    [pattern, flags],
  );

  const patternError =
    !compileResult.ok && pattern.length > 0 ? compileResult.error : null;

  const matchTask = useCallback(async (signal: AbortSignal) => {
    if (!compileResult.ok) return EMPTY_MATCH_RESULT;
    return runMatchesSafe(pattern, flags, testString, undefined, signal);
  }, [compileResult, pattern, flags, testString]);
  const {
    value: matchResult,
    pending,
    error: matchError,
    runNow,
  } = useRegexWorker(matchTask, EMPTY_MATCH_RESULT);

  const matches = pending || matchError ? EMPTY_MATCH_RESULT.results : matchResult.results;

  const handleJumpToMatch = useCallback(
    (matchId: number) => {
      const match = matches[matchId];
      if (!match) return;
      testStringRef.current?.focusMatch(matchId, match.index, match.length);
    },
    [matches],
  );

  const literal = compileResult.ok ? compileResult.regex.toString() : "";

  const handleShare = useCallback(async () => {
    if (typeof window === "undefined") return;
    const { hash, truncated } = encodeState({
      pattern,
      flags,
      test: testString,
      replacement,
    });
    const url = `${window.location.origin}${window.location.pathname}#${hash}`;
    const result = await copyToClipboard(url);
    if (!result.success) {
      toast({
        title: "Could not copy link",
        description: result.error,
        variant: "destructive",
      });
      return;
    }
    toast({
      title: truncated ? "Shareable link copied" : "Link copied",
      description: truncated
        ? "Test string trimmed to 8 KB to fit in the URL."
        : "URL with the current pattern + test is on your clipboard.",
    });
  }, [pattern, flags, testString, replacement, toast]);

  const testBytes = useMemo(() => {
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(testString).length;
    }
    return testString.length;
  }, [testString]);

  const setReplaceOpen = useRegexTester((s) => s.setReplaceOpen);
  const replaceOpen = useRegexTester((s) => s.replaceOpen);

  const handleEmailStarter = () => {
    if (!EMAIL_STARTER) return;
    setPattern(EMAIL_STARTER.pattern);
    setFlags(EMAIL_STARTER.flags);
    patternInputRef.current?.focus();
  };

  const onKey = async (e: KeyboardEvent<HTMLDivElement>) => {
    if (!(e.target instanceof Node) || !e.currentTarget.contains(e.target)) return;
    if ((!e.metaKey && !e.ctrlKey) || e.altKey || e.nativeEvent.isComposing) return;
    const key = e.key.toLowerCase();
    if (!["enter", "k", "l", "/"].includes(key) && !(e.shiftKey && (key === "c" || key === "s"))) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    if (key === "enter") runNow();
    if (key === "k") patternInputRef.current?.focus();
    if (key === "l") testStringRef.current?.focus();
    if (key === "/") setReplaceOpen(!replaceOpen);
    if (key === "s") await handleShare();
    if (key === "c" && literal) {
      const result = await copyToClipboard(literal);
      toast(result.success
        ? { title: "Literal copied" }
        : { title: "Copy failed", description: result.error, variant: "destructive" });
    }
  };

  const reduceMotion = useReducedMotion();
  const containerVariants = reduceMotion ? {} : staggerContainer;
  const itemVariants = reduceMotion ? {} : staggerItem;
  const headerVariants = reduceMotion ? {} : fadeInUp;

  const patternRow = (
    <PatternRow
      ref={patternInputRef}
      error={patternError}
      literal={literal}
      onShare={handleShare}
      compact={compact}
      exportSlot={(
        <SnippetCardExport
          pattern={pattern}
          flags={flags}
          matches={matches}
          menuItem={!compact}
        />
      )}
    />
  );

  const testEditor = (
    <TestStringArea
      ref={testStringRef}
      matches={matches}
      hoveredMatchId={hoveredMatchId}
      onHoverMatch={setHoveredMatchId}
      compact={compact}
    />
  );

  const results = (
    <MatchesPanel
      matches={matches}
      hoveredMatchId={hoveredMatchId}
      onHoverMatch={setHoveredMatchId}
      onJumpToMatch={handleJumpToMatch}
      {...(!compact ? { onBackToText: () => testStringRef.current?.focus() } : {})}
      compact={compact}
      emptyMessage={
        patternError ? "Fix the pattern to see matches."
          : !pattern ? "Enter a pattern to start matching."
          : pending ? "Checking the test string…"
          : matchError || matchResult.timedOut ? "Matching did not complete."
          : "The pattern did not match the test string."
      }
    />
  );

  const statusFooter = (
    <StatusFooter
      matchCount={matches.length}
      elapsedMs={matchResult.elapsedMs}
      bytes={testBytes}
      cap={TEST_BYTE_CAP}
      timedOut={matchResult.timedOut}
      hardTimeout={matchResult.hardTimeout}
      pending={pending}
      error={matchError}
      compact={compact}
    />
  );

  const keyboardHelp = (
    <details className="text-xs text-muted-foreground">
      <summary className="min-h-touch cursor-pointer py-3.5 font-medium">
        Keyboard shortcuts
      </summary>
      <p className="pb-2 leading-relaxed">
        Hold Ctrl or ⌘: Enter runs the pattern; K focuses the pattern; Shift+L focuses the test string;
        / toggles Replace mode; Shift+C copies the literal; Shift+S copies the link.
        In the match list, ↑/↓ selects a row and Enter jumps to it.
        {compact && " Esc closes the inspector and returns to the prompt."}
      </p>
    </details>
  );

  if (compact) {
    return (
      <div onKeyDown={onKey} className="w-full min-w-0 space-y-4">
        <div className="border-b border-border pb-2">
          <p className="text-sm leading-relaxed">
            <code className="text-primary">/regex</code> inspector
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Edit captures, flags, multiline text and replacements here. For a quick match,
            run <code className="text-foreground">/regex /\d+/g a1b22</code> at the prompt.
          </p>
          {keyboardHelp}
        </div>
        {patternRow}
        {testEditor}
        {results}
        <ReplacePanel />
        {statusFooter}
        <details className="border-t border-border">
          <summary className="min-h-touch cursor-pointer py-3 text-sm font-medium">
            Regex reference
          </summary>
          <ReferencePanel onInsertAtCaret={handleInsertAtCaret} />
        </details>
      </div>
    );
  }

  return (
    <motion.div
      onKeyDown={onKey}
      className="mx-auto max-w-5xl space-y-4 pb-4 pt-[4.75rem] sm:space-y-5 lg:pt-20
        [@media(orientation:landscape)_and_(max-height:480px)]:space-y-2
        [@media(orientation:landscape)_and_(max-height:480px)]:pt-12"
      variants={containerVariants}
      initial="hidden"
      animate="show"
    >
      <motion.div variants={headerVariants}>
        <ToolWorkspaceHeading title="Regex Tester">Test patterns and inspect matches.</ToolWorkspaceHeading>
      </motion.div>

      <motion.div variants={itemVariants}>
        <Card className="min-w-0">
          <div className="border-b border-border bg-muted/20 px-2 py-2 min-[360px]:px-3 sm:px-5">
            {patternRow}
          </div>
          <div className="grid min-w-0 items-start gap-2 px-3 py-2 sm:gap-4 sm:px-5
            md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:gap-5
            [@media(min-width:620px)_and_(orientation:landscape)_and_(max-height:480px)]:grid-cols-2">
            {testEditor}
            <div className="min-w-0 border-t border-border pt-1 md:border-0 md:pt-0
              [@media(min-width:620px)_and_(orientation:landscape)_and_(max-height:480px)]:border-0
              [@media(min-width:620px)_and_(orientation:landscape)_and_(max-height:480px)]:pt-0">
              {results}
            </div>
          </div>
          <div className="border-t border-border px-3 sm:px-5">
            <ReplacePanel />
          </div>
          {statusFooter}
        </Card>
      </motion.div>

      <section aria-label="Regex reference" className="space-y-2">
        <ReferenceSheet onInsertAtCaret={handleInsertAtCaret} />
        <h2 className="hidden text-base font-semibold sm:block">Regex reference</h2>
        <div className="hidden sm:block">
          <ReferencePanel onInsertAtCaret={handleInsertAtCaret} />
        </div>
        <div className="flex flex-wrap items-start gap-x-4">
          {EMAIL_STARTER && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-touch text-xs"
              onClick={handleEmailStarter}
            >
              Try email pattern
            </Button>
          )}
          {keyboardHelp}
        </div>
      </section>
    </motion.div>
  );
}
