import { readFileSync } from "node:fs";
import { join } from "node:path";
import ReactMarkdown from "react-markdown";
import type { Metadata } from "next";
import { socialImage } from "@/lib/social-preview";

const description =
  "See what Astraa keeps in your browser and when it uses online services, cookies, or analytics.";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description,
  openGraph: {
    images: [socialImage],
    title: "Privacy Policy",
    description,
    url: "/privacy",
  },
  alternates: { canonical: "/privacy" },
};

function sectionId(heading: string): string {
  return heading.toLowerCase().replaceAll(" ", "-");
}

export default function PrivacyPolicy() {
  const filePath = join(process.cwd(), "app/(site)/privacy/privacy-policy.md");
  const content = readFileSync(filePath, "utf8");
  const sections = Array.from(content.matchAll(/^## (.+)$/gm), ([, heading]) => heading ?? "");

  return (
    <article
      aria-labelledby="privacy-title"
      className="mx-auto max-w-5xl pb-10 pt-24 sm:pb-14 sm:pt-28"
    >
      <header className="border-b border-border pb-7 sm:pb-9">
        <p className="font-mono text-xs font-medium uppercase tracking-widest text-primary">
          Astraa / Data handling
        </p>
        <h1 id="privacy-title" className="mt-3 text-4xl font-bold tracking-tight sm:text-6xl">
          Privacy Policy
        </h1>
        <p className="mt-4 max-w-[55ch] text-lg leading-relaxed text-muted-foreground">
          Most tools work in your browser. Here’s what stays there, what gets saved, and when
          Astraa connects to online services.
        </p>
        <p className="mt-4 font-mono text-xs text-muted-foreground">
          Last updated <time dateTime="2026-12-23">December 23, 2026</time>
        </p>
      </header>

      <div className="grid items-start gap-8 pt-6 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-12">
        <nav
          aria-labelledby="privacy-contents"
          className="rounded-lg border border-border bg-card px-4 py-3 md:px-5"
        >
          <p
            id="privacy-contents"
            className="mb-1 font-mono text-xs font-medium uppercase tracking-widest text-primary"
          >
            On this page
          </p>
          <ol className="divide-y divide-border">
            {sections.map((heading, index) => (
              <li key={heading}>
                <a
                  href={`#${sectionId(heading)}`}
                  className="flex min-h-touch items-center gap-3 py-2 text-sm font-medium
                    leading-snug text-foreground underline-offset-4 hover:underline
                    focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2
                    focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span aria-hidden="true" className="font-mono text-xs text-muted-foreground">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="max-w-[65ch] space-y-4 text-base leading-relaxed text-foreground">
          <ReactMarkdown
            components={{
              h2: ({ children }) => (
                <h2
                  id={sectionId(String(children))}
                  tabIndex={-1}
                  className="scroll-mt-32 border-t border-border pt-6 text-2xl font-semibold
                    tracking-tight first:border-t-0 first:pt-0 focus-visible:outline
                    focus-visible:outline-2 focus-visible:outline-offset-4
                    focus-visible:outline-primary"
                >
                  {children}
                </h2>
              ),
              ul: ({ children }) => <ul className="list-disc space-y-3 pl-5">{children}</ul>,
              code: ({ children }) => (
                <code className="whitespace-nowrap rounded bg-muted px-1 text-[0.875em]">
                  {children}
                </code>
              ),
              a: ({ children, href }) => (
                <a
                  href={href}
                  className="inline-flex min-h-touch items-center break-all font-medium
                    text-primary underline underline-offset-4 focus-visible:outline
                    focus-visible:outline-2 focus-visible:outline-offset-2
                    focus-visible:outline-primary"
                >
                  {children}
                </a>
              ),
            }}
          >
            {content}
          </ReactMarkdown>
        </div>
      </div>
    </article>
  );
}
