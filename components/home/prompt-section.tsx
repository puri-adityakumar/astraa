"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type CSSProperties,
  type DragEvent,
  type FormEvent,
  type ReactNode,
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
import { OutputBlocks } from "@/components/terminal/output-blocks";
import { switchToTerminalFlavour } from "@/components/try-terminal";
import { DitherReveal } from "./dither-reveal";
import { SteppedHeading } from "./stepped-heading";
import { GUTTER } from "./styles";

const TYPE_MS = 55;
const LANE = "grid gap-3 py-6 md:grid-cols-[9rem_minmax(0,1fr)] md:items-start md:gap-6";
const CARD = "rounded-xl border border-term-surface2 bg-term-bg";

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

function Lane({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={LANE}>
      <p className="font-mono text-sm text-muted-foreground md:pt-3">{label}</p>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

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
  const lanes = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const latest = useRef(0);
  const ans = useRef(0);
  const reducedMotion = useReducedMotion();
  const [value, setValue] = useState("");
  const [result, setResult] = useState<
    { id: number; answer: AnswerViewProps["result"] } | null
  >(null);
  const [liveText, setLiveText] = useState("");
  const [sqlBlocked, setSqlBlocked] = useState(false);

  const run = async (input: string) => {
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
      if (touched.current) setLiveText(promptAnnouncement(next));
    }
  };

  const takeOver = () => {
    touched.current = true;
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
    const element = lanes.current;
    if (!element) return;
    const demo = PROMPT_EXAMPLES[0];
    let timer: ReturnType<typeof setInterval> | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      if (touched.current) return;
      let length = reducedMotion ? demo.length - 1 : 0;
      timer = setInterval(() => {
        if (touched.current) {
          clearInterval(timer);
          return;
        }
        length += 1;
        setValue(demo.slice(0, length));
        if (length < demo.length) return;
        clearInterval(timer);
        void run(demo);
      }, TYPE_MS);
    }, { threshold: 0.5 });
    observer.observe(element);
    return () => {
      observer.disconnect();
      clearInterval(timer);
    };
  }, [reducedMotion]);

  return (
    <div
      ref={lanes}
      style={FOLDOUT_VARS}
      className="mt-12 divide-y divide-border border-y border-border sm:mt-16"
    >
      <Lane label="Try one">
        <ul className="flex flex-wrap gap-2">
          {PROMPT_EXAMPLES.map((example) => (
            <li key={example}>
              <button
                type="button"
                onClick={() => runNow(example)}
                className={cn(
                  "min-h-touch rounded-lg border border-border bg-card/70 px-3 font-mono text-sm",
                  "text-foreground transition-colors hover:border-primary hover:text-primary",
                  "focus-visible:outline",
                )}
              >
                {example}
              </button>
            </li>
          ))}
        </ul>
      </Lane>
      <Lane label="You type">
        <form onSubmit={submit} className={cn(CARD, "flex items-center gap-3 py-2 pl-5 pr-2")}>
          <label htmlFor="landing-prompt" className="font-mono text-xl text-term-accent">
            <span aria-hidden="true">›</span>
            <span className="sr-only">Command</span>
          </label>
          <input
            id="landing-prompt"
            value={value}
            onFocus={takeOver}
            onChange={(event) => {
              setValue(event.target.value);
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
              "min-h-touch shrink-0 rounded-lg bg-term-accent px-4 font-mono text-sm font-semibold",
              "text-term-bg focus-visible:outline",
            )}
          >
            Enter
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
      </Lane>
      <Lane label="You get">
        <div className={cn(CARD, "min-h-24 p-5")}>
          {result ? (
            <DitherReveal key={result.id} className="block">
              <AnswerView result={result.answer} onRun={runNow} />
            </DitherReveal>
          ) : (
            <p className="font-mono text-sm leading-6 text-term-muted">
              The answer. That&apos;s the whole flow.
            </p>
          )}
        </div>
        <div role="status" className="sr-only">{liveText}</div>
      </Lane>
    </div>
  );
}

export function PromptSection() {
  return (
    <section aria-labelledby="prompt-heading" className={cn(GUTTER, "pt-32 sm:pt-48")}>
      <SteppedHeading
        id="prompt-heading"
        size="large"
        lines={["Hate clicking around?", "Just type it."]}
      />
      <p className="mt-7 max-w-[34rem] text-lg leading-7 text-muted-foreground">
        Astraa also comes as a Terminal: one prompt, the same tools, answers on the next line.{" "}
        <strong className="font-semibold text-foreground">Go ahead, this one works.</strong>
      </p>
      <LivePrompt />
      <button
        type="button"
        onClick={switchToTerminalFlavour}
        className={cn(
          "mt-6 inline-flex min-h-touch items-center font-semibold text-primary underline",
          "underline-offset-4 focus-visible:outline",
        )}
      >
        Switch the whole site to Terminal
      </button>
    </section>
  );
}
