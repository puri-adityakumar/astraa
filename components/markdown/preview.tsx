"use client";

import { useEffect, useState, type ComponentProps } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useTheme } from "next-themes";
import type { Pluggable } from "unified";

import { markdownUrlTransform } from "@/lib/markdown/url-transform";
import { cn } from "@/lib/utils";
import { ScrollFadeArea } from "./scroll-container";

const PRELOADED_LANGS = ["javascript", "typescript", "python", "bash", "json", "markdown"];

let highlighterPromise: Promise<{
  codeToHtml: (code: string, opts: { lang: string; theme: string }) => Promise<string>;
}> | null = null;

const getHighlighter = async () => {
  if (!highlighterPromise) {
    highlighterPromise = import("shiki").then(async (shiki) => {
      const hl = await shiki.createHighlighter({
        themes: ["github-dark", "github-light"],
        langs: PRELOADED_LANGS,
      });
      return {
        codeToHtml: async (code, opts) => hl.codeToHtml(code, opts),
      };
    });
  }
  return highlighterPromise;
};

let mermaidPromise: Promise<typeof import("mermaid").default> | null = null;
const getMermaid = () => {
  if (!mermaidPromise) {
    mermaidPromise = import("mermaid").then((m) => {
      m.default.initialize({ startOnLoad: false, securityLevel: "strict" });
      return m.default;
    });
  }
  return mermaidPromise;
};

function MermaidBlock({ source }: { source: string }) {
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getMermaid()
      .then((mermaid) =>
        mermaid.render(`m-${Math.random().toString(36).slice(2)}`, source),
      )
      .then((res) => {
        if (!cancelled) {
          setSvg(res.svg);
          setError(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Mermaid parse error");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [source]);

  if (error) {
    return (
      <pre className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-xs">
        Mermaid error: {error}
      </pre>
    );
  }
  if (!svg) return <pre className="rounded-md bg-muted p-3 text-xs">Rendering diagram…</pre>;
  // SVG is sanitized by Mermaid (securityLevel: "strict" set in getMermaid)
  return <div className="my-3 overflow-auto" dangerouslySetInnerHTML={{ __html: svg }} />;
}

function CodeBlock({ className, children }: ComponentProps<"code">) {
  const { forcedTheme, resolvedTheme } = useTheme();
  const [html, setHtml] = useState<string | null>(null);
  const code = String(children ?? "");
  const match = className?.match(/language-(\w+)/);
  const lang = (match?.[1] ?? "text").toLowerCase();
  const inline = !match && !code.includes("\n");

  useEffect(() => {
    if (inline) return;
    let cancelled = false;
    // Terminal panels force the scheme's kind; legacy pages resolve it.
    const isDark = (forcedTheme ?? resolvedTheme) === "dark";
    getHighlighter()
      .then((hl) =>
        hl.codeToHtml(code, {
          lang: PRELOADED_LANGS.includes(lang) ? lang : "text",
          theme: isDark ? "github-dark" : "github-light",
        }),
      )
      .then((out) => {
        if (!cancelled) setHtml(out);
      })
      .catch(() => {
        if (!cancelled) setHtml(null);
      });
    return () => {
      cancelled = true;
    };
  }, [code, lang, forcedTheme, resolvedTheme, inline]);

  if (!inline && lang === "mermaid") {
    return <MermaidBlock source={code} />;
  }

  if (inline) {
    return <code className="rounded bg-muted px-1 py-0.5">{children}</code>;
  }
  if (html) {
    return (
      <div className="overflow-x-auto rounded-md" dangerouslySetInnerHTML={{ __html: html }} />
    );
  }
  return (
    <pre className="overflow-x-auto rounded-md bg-muted p-3 text-sm">
      <code>{code}</code>
    </pre>
  );
}

type PreviewProps = { content: string; panel: boolean };

export function Preview({ content, panel }: PreviewProps) {
  const [debounced, setDebounced] = useState(content);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(content), 200);
    return () => window.clearTimeout(t);
  }, [content]);

  const hasMath = /\$[^$\n]+\$|\$\$[\s\S]+?\$\$/.test(debounced);
  const [mathPlugins, setMathPlugins] = useState<{ remark: Pluggable; rehype: Pluggable } | null>(
    null,
  );

  useEffect(() => {
    if (!hasMath || mathPlugins) return;
    Promise.all([
      import("remark-math"),
      import("rehype-katex"),
      import("katex/dist/katex.min.css"),
    ])
      .then(([rm, rk]) => {
        setMathPlugins({ remark: rm.default, rehype: rk.default });
      })
      .catch(() => {
        // leave raw — toast handled in a later task
      });
  }, [hasMath, mathPlugins]);

  const rendered = content.trim() === "" ? (
    <p className="text-muted-foreground">Nothing to preview yet. Switch to Edit to start writing.</p>
  ) : (
    <ReactMarkdown
      urlTransform={markdownUrlTransform}
      remarkPlugins={[
        remarkGfm,
        ...(hasMath && mathPlugins ? [mathPlugins.remark] : []),
      ]}
      rehypePlugins={hasMath && mathPlugins ? [mathPlugins.rehype] : []}
      components={{
        code: CodeBlock,
        pre: ({ children }) => <>{children}</>,
        table: ({ children }) => (
          <div className="overflow-x-auto">
            <table>{children}</table>
          </div>
        ),
      }}
    >
      {debounced || content}
    </ReactMarkdown>
  );

  const proseClasses = cn(
    "prose max-w-none dark:prose-invert [overflow-wrap:anywhere] prose-img:max-w-full",
    "[&_.task-list-item>input]:m-0 [&_.task-list-item>input]:inline-block",
    "[&_.task-list-item>input]:size-4 [&_.task-list-item>input]:min-w-0",
    "[&_.task-list-item>input]:min-h-0 [&_.task-list-item>input]:align-middle",
  );

  if (panel) {
    return (
      <div
        className={cn(
          "markdown-preview h-full overflow-auto overscroll-contain px-4 py-4 sm:px-5",
          "prose-sm",
          proseClasses,
        )}
        aria-label="Markdown preview"
        role="region"
        tabIndex={0}
      >
        {rendered}
      </div>
    );
  }

  return (
    <ScrollFadeArea
      className="h-full"
      viewportClassName="markdown-preview"
      aria-label="Markdown preview"
      role="region"
      tabIndex={0}
    >
      <div className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-10 sm:py-12">
        <div
          className={cn(
            "prose-neutral sm:prose-base [&_.shiki]:border [&_.shiki]:border-border",
            proseClasses,
          )}
        >
          {rendered}
        </div>
      </div>
    </ScrollFadeArea>
  );
}
