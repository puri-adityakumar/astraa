"use client";

import { ArrowUpRight, CornerDownLeft, RotateCcw } from "lucide-react";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type CSSProperties,
  type DragEvent,
  type FormEvent,
} from "react";

import { useReducedMotion } from "@/lib/animations/hooks";
import { rejectsSqlInsertion } from "@/lib/terminal/parse";
import { getScheme, schemeSurfaces } from "@/lib/terminal/themes";
import { TERM_CSS_VARS } from "@/lib/terminal/theme-css";
import { cn } from "@/lib/utils";
import { PROMPT_EXAMPLES } from "@/lib/web/landing";
import {
  answerPrompt,
  nextPromptAns,
  promptAnnouncement,
  type PromptAnswer,
} from "@/lib/web/landing-prompt";
import { FoldoutMark } from "@/components/terminal/foldout-mark";
import { OutputBlocks } from "@/components/terminal/output-blocks";
import { switchToTerminalFlavour } from "@/components/try-terminal";
import { DitherReveal } from "./dither-reveal";
import { SteppedHeading } from "./stepped-heading";
import { GUTTER } from "./styles";

const TYPE_MS = 72;
const EXAMPLE_LABELS = [
  "Convert units", "Calculate", "Encode Base64", "Match digits", "Hash text", "Make a password",
] as const;

const FOLDOUT_VARS: CSSProperties = (() => {
  const scheme = getScheme("foldout");
  const surfaces = schemeSurfaces(scheme);
  const colors = Object.entries(TERM_CSS_VARS).map(([key, name]) => [
    name,
    scheme.colors[key as keyof typeof TERM_CSS_VARS],
  ]);
  return {
    ...Object.fromEntries(colors),
    "--term-low": surfaces.low,
    "--term-strong": surfaces.strong,
    "--term-result": surfaces.result,
  } as CSSProperties;
})();

interface AnswerViewProps {
  result: Exclude<PromptAnswer, { kind: "clear" }>;
  onRun: (input: string) => void;
}

function AnswerView({ result, onRun }: AnswerViewProps) {
  if (result.kind === "blocks") return <OutputBlocks blocks={result.blocks} onRun={onRun} />;
  const link = "inline-flex min-h-touch items-center text-term-accent underline underline-offset-4";
  return (
    <p className="font-mono text-sm leading-6 text-term-fg">
      {result.kind === "page" ? "That one has its own page. " : "That one needs the Terminal. "}
      {result.kind === "page" ? (
        <Link href={result.href} className={link}>Open it</Link>
      ) : (
        <button type="button" onClick={switchToTerminalFlavour} className={link}>
          Switch over
        </button>
      )}
    </p>
  );
}

/** A working copy of the Terminal prompt, running the real command engine. */
function LivePrompt() {
  const panel = useRef<HTMLDivElement>(null);
  const [demo, setDemo] = useState(0);
  const [pressing, setPressing] = useState(false);
  const latest = useRef(0);
  const ans = useRef(0);
  const reducedMotion = useReducedMotion();
  const [value, setValue] = useState("");
  const [result, setResult] = useState<
    { id: number; answer: AnswerViewProps["result"] } | null
  >(null);
  const [liveText, setLiveText] = useState("");
  const [sqlBlocked, setSqlBlocked] = useState(false);

  const run = async (input: string, announce = true) => {
    const id = ++latest.current;
    setResult((previous) => {
      const answer = previous?.answer;
      return answer?.kind === "blocks" && answer.blocks.some((block) => block.type === "secret")
        ? null
        : previous;
    });
    setLiveText("");
    setSqlBlocked(false);
    const next = await answerPrompt(input, ans.current);
    if (!next || id !== latest.current) return;
    ans.current = nextPromptAns(ans.current, next);
    if (next.kind === "clear") {
      setValue("");
      setResult(null);
    } else {
      setResult({ id, answer: next });
      if (announce) setLiveText(promptAnnouncement(next));
    }
  };

  const takeOver = () => {
    setDemo(-1);
    setPressing(false);
  };

  const guardSql = (event: ClipboardEvent<HTMLInputElement> | DragEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const drop = "dataTransfer" in event;
    const data = drop ? event.dataTransfer : event.clipboardData;
    if (rejectsSqlInsertion(
      input.value, input.selectionStart ?? 0, input.selectionEnd ?? 0, data.getData("text"), drop,
    )) {
      event.preventDefault();
      takeOver();
      setSqlBlocked(true);
    }
  };

  const runNow = (input: string) => {
    takeOver();
    setValue(input);
    void run(input);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    runNow(value);
  };

  useEffect(() => {
    const element = panel.current;
    if (!element || demo < 0) return;
    const command = PROMPT_EXAMPLES[0];
    let timer: ReturnType<typeof setTimeout>;
    let length = 0;
    function typeNext() {
      length = reducedMotion ? command.length : length + 1;
      setValue(command.slice(0, length));
      if (length < command.length) {
        timer = setTimeout(typeNext, TYPE_MS);
        return;
      }
      if (!reducedMotion) {
        setPressing(true);
        timer = setTimeout(() => setPressing(false), 220);
      }
      void run(command, demo > 0);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      typeNext();
    }, { threshold: 0.25 });
    observer.observe(element);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [demo, reducedMotion]);

  const replay = () => {
    latest.current += 1;
    setValue("");
    setResult(null);
    setPressing(false);
    setLiveText("");
    setSqlBlocked(false);
    setDemo((current) => Math.max(1, current + 1));
  };

  return (
    <div
      ref={panel}
      style={FOLDOUT_VARS}
      className={cn(
        "min-w-0 overflow-hidden rounded-2xl border border-term-surface2 bg-term-bg text-term-fg",
        "shadow-[0_20px_64px_-24px_rgb(24_58_182/0.5)]",
      )}
    >
      <div className="flex items-center justify-between bg-[var(--term-low)] px-4 py-1 sm:px-6">
        <div className="flex items-center gap-2 font-mono text-sm">
          <FoldoutMark className="size-5 text-term-accent" />
          astraa <span className="text-term-muted">/ terminal</span>
        </div>
        <button
          type="button"
          onClick={replay}
          aria-label="Replay the unit conversion demo"
          className="flex min-h-touch items-center gap-2 text-sm text-term-muted hover:text-term-fg"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          Replay
        </button>
      </div>
      <div className="px-4 py-6 sm:px-7">
        <p id="prompt-hint" className="text-sm text-term-muted">
          {demo >= 0 ? "Convert 10 kilometres to miles" : "Your command"}
        </p>
        <form
          onSubmit={submit}
          className={cn(
            "mt-1 flex items-center gap-2 border-b border-term-surface2 pb-3",
            "focus-within:border-term-accent sm:gap-3",
          )}
        >
          <label htmlFor="landing-prompt" className="font-mono text-xl text-term-accent">
            <span aria-hidden="true">›</span>
            <span className="sr-only">Command</span>
          </label>
          <input
            id="landing-prompt"
            aria-describedby="prompt-hint"
            value={value}
            onFocus={takeOver}
            onChange={(event) => {
              takeOver();
              latest.current += 1;
              setValue(event.target.value);
              setResult(null);
              setLiveText("");
              setSqlBlocked(false);
            }}
            onPaste={guardSql}
            onDrop={guardSql}
            placeholder="Type a command or 2 + 2"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            className={cn(
              "h-14 min-w-0 flex-1 bg-transparent font-mono text-base text-term-fg sm:text-xl",
              "caret-term-accent placeholder:text-term-muted focus-visible:outline-none",
            )}
          />
          <button
            type="submit"
            className={cn(
              "inline-flex min-h-touch min-w-touch shrink-0 items-center justify-center gap-2",
              "rounded-lg bg-term-accent font-mono text-sm font-semibold sm:px-4",
              "text-term-bg shadow-[0_3px_0_#bd8426] focus-visible:outline",
              "motion-safe:transition-transform active:translate-y-0.5 active:shadow-none",
              pressing && "translate-y-0.5 shadow-none",
            )}
          >
            <span className="sr-only sm:not-sr-only">Enter</span>
            <CornerDownLeft aria-hidden="true" className="size-4" />
          </button>
        </form>
        <div role="status" className="font-mono text-sm">
          {sqlBlocked && (
            <p>
              Multiline SQL was not inserted.{" "}
              <Link className="inline-flex min-h-touch items-center underline" href="/tools/sql">
                Open the SQL editor
              </Link>
            </p>
          )}
        </div>
        <div className="min-h-20 pt-5">
          <p className="mb-1 text-sm text-term-muted">Result</p>
          {result ? (
            <DitherReveal key={result.id} className="block">
              <AnswerView result={result.answer} onRun={runNow} />
            </DitherReveal>
          ) : (
            <p className="font-mono text-sm leading-6 text-term-muted">
              Press Enter to run the command.
            </p>
          )}
        </div>
        <div role="status" className="sr-only">{liveText}</div>
      </div>
      <div className="border-t border-term-surface2 bg-term-surface px-4 py-5 sm:px-7">
        <p className="mb-3 text-sm text-term-muted">Try another example</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PROMPT_EXAMPLES.map((example, index) => (
            <button
              type="button"
              key={example}
              onClick={() => runNow(example)}
              title={example}
              className={cn(
                "min-h-touch rounded-lg border px-1 text-sm hover:border-term-accent",
                "focus-visible:outline motion-safe:transition-colors",
                value === example
                  ? "border-term-accent bg-[#ffce4b14] text-term-accent"
                  : "border-term-surface2 text-term-fg",
              )}
            >
              {EXAMPLE_LABELS[index]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PromptSection() {
  return (
    <section
      aria-labelledby="prompt-heading"
      className={cn(
        GUTTER,
        "grid items-start gap-8 pt-32 sm:pt-48 lg:grid-cols-[4fr_6fr] lg:gap-14",
      )}
    >
      <div className="lg:pt-6">
        <SteppedHeading
          id="prompt-heading"
          size="large"
          lines={["Meet the", "Terminal."]}
        />
        <p className="mt-7 max-w-sm text-lg leading-7 text-muted-foreground">
          In Terminal, you type a command instead of opening a tool. Here,{" "}
          <code className="text-base font-semibold text-foreground">/units</code> picks the
          converter and{" "}
          <code className="whitespace-nowrap text-base font-semibold text-foreground">
            10 km to mi
          </code>{" "}
          tells it what to convert.
        </p>
        <p className="mt-3 text-lg font-semibold">Change 10 to 25 and press Enter.</p>
      </div>
      <LivePrompt />
      <button
        type="button"
        onClick={switchToTerminalFlavour}
        className={cn(
          "inline-flex min-h-touch items-center gap-2 justify-self-start",
          "font-semibold text-primary",
          "underline-offset-4 hover:underline focus-visible:outline lg:col-start-2 lg:-mt-10",
        )}
      >
        Switch to Terminal
        <ArrowUpRight aria-hidden="true" className="size-4" />
      </button>
    </section>
  );
}
