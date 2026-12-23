"use client";

import { memo, useEffect, useState, type ComponentProps } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { useTheme } from "next-themes";
import type { Pluggable } from "unified";

import { markdownUrlTransform } from "@/lib/markdown/url-transform";
import { cn } from "@/lib/utils";
import { ScrollFadeArea } from "./scroll-container";

type Highlighting = typeof import("@/lib/markdown/highlight");
let highlighting: Highlighting | undefined;
let highlightingPromise: Promise<Highlighting> | undefined;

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

function HighlightedBlock({ code, lang }: { code: string; lang: string }) {
  const { forcedTheme, resolvedTheme } = useTheme();
  const theme = (forcedTheme ?? resolvedTheme) === "dark" ? "github-dark" : "github-light";
  const [highlight, setHighlight] = useState<{
    code: string; lang: string; theme: typeof theme; html: string;
  } | null>(() => {
    const html = highlighting?.getCachedMarkdownCode(code, lang, theme);
    return html === undefined ? null : { code, lang, theme, html };
  });
  const sameSource = highlight?.code === code && highlight.lang === lang;
  const current = sameSource && highlight.theme === theme;

  useEffect(() => {
    if (current) return;
    let cancelled = false;
    const renderHtml = async () => {
      highlighting ??= await (highlightingPromise ??= import("@/lib/markdown/highlight"));
      if (cancelled) return;
      const html = await highlighting.highlightMarkdownCode(code, lang, theme);
      if (!cancelled) setHighlight({ code, lang, theme, html });
    };
    void renderHtml().catch(() => {
      if (!cancelled) setHighlight(null);
    });
    return () => {
      cancelled = true;
    };
  }, [code, lang, theme, current]);
  if (sameSource) {
    return (
      <div className="overflow-x-auto rounded-md"
        dangerouslySetInnerHTML={{ __html: highlight.html }}
      />
    );
  }
  return (
    <pre className="overflow-x-auto rounded-md bg-muted p-3 text-sm">
      <code>{code}</code>
    </pre>
  );
}

function CodeBlock({ className, children }: ComponentProps<"code">) {
  const code = String(children ?? "");
  const match = className?.match(/language-(\w+)/);
  const lang = (match?.[1] ?? "text").toLowerCase();
  if (!match && !code.includes("\n")) {
    return <code className="rounded bg-muted px-1 py-0.5">{children}</code>;
  }
  if (lang === "mermaid") return <MermaidBlock source={code} />;
  return <HighlightedBlock code={code} lang={lang} />;
}

const COMPONENTS: Components = {
  code: CodeBlock,
  pre: ({ children }) => <>{children}</>,
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table>{children}</table>
    </div>
  ),
};

type PreviewProps = { content: string; panel: boolean };

export const Preview = memo(function Preview({ content, panel }: PreviewProps) {
  const hasMath = /\$[^$\n]+\$|\$\$[\s\S]+?\$\$/.test(content);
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
      components={COMPONENTS}
    >
      {content}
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
      observeMutations={false}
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
});
