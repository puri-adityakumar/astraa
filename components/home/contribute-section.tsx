"use client";

import { Bug, Github } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";
import { GITHUB_REPO_URL } from "@/lib/web/github";
import { ContributorAvatar } from "@/components/contributor-avatar";
import { Button } from "@/components/ui/button";
import { SteppedHeading } from "./stepped-heading";
import { PRIMARY_ACTION, SECONDARY_ACTION } from "./styles";

interface Contributor {
  id: number;
  login: string;
  avatar_url?: string | null;
  html_url: string;
  contributions: number;
}

const EXCLUDED_USERS = [
  "puri-adityakumar",
  "vercel[bot]",
  "dependabot[bot]",
  "github-actions[bot]",
];

const SHOWN_CONTRIBUTORS = 10;

function OutLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-foreground underline underline-offset-4 hover:text-primary"
    >
      {children}
    </a>
  );
}

const STEPS = [
  {
    title: "Star the repo",
    detail: "It takes a second and helps other people find it.",
  },
  {
    title: "Skim the ground rules",
    detail: (
      <>
        That&apos;s the{" "}
        <OutLink href={`${GITHUB_REPO_URL}/blob/main/CONTRIBUTING.md`}>
          contributing guide
        </OutLink>{" "}
        and the{" "}
        <OutLink href={`${GITHUB_REPO_URL}/blob/main/CODE_OF_CONDUCT.md`}>
          code of conduct
        </OutLink>.
      </>
    ),
  },
  {
    title: "Pick an issue, or open one",
    detail: "Bugs, new tools and small annoyances all count.",
  },
  {
    title: "Stuck? Say hi",
    detail: (
      <>
        Aditya is on <OutLink href="https://x.com/adityawaslost">X (@adityawaslost)</OutLink>{" "}
        and at{" "}
        <a
          href="mailto:kumar.adityapuri@gmail.com"
          className="break-words text-foreground underline underline-offset-4 hover:text-primary"
        >
          kumar.adityapuri@gmail.com
        </a>.
      </>
    ),
  },
];

export function ContributeSection({ heading = "h2" }: { heading?: "h1" | "h2" }) {
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [status, setStatus] = useState<"loading" | "loaded" | "unavailable">("loading");
  const [attempt, setAttempt] = useState(0);
  const contributorsHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("https://api.github.com/repos/puri-adityakumar/astraa/contributors", {
      signal: controller.signal,
    })
      .then(res => {
        if (!res.ok) throw new Error("Could not load contributors");
        return res.json();
      })
      .then(data => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(data)) throw new Error("Expected a contributor list");
        setContributors(data.filter(
          (contributor: Contributor) => !EXCLUDED_USERS.includes(contributor.login),
        ));
        setStatus("loaded");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("unavailable");
      });
    return () => controller.abort();
  }, [attempt]);

  function retryContributors() {
    contributorsHeading.current?.focus();
    setStatus("loading");
    setAttempt(current => current + 1);
  }

  return (
    <section
      id="contribute"
      aria-labelledby="contribute-heading"
      className="grid scroll-mt-24 gap-x-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
    >
      <SteppedHeading
        as={heading}
        id="contribute-heading"
        size="large"
        lines={["Missing something?", "Build it."]}
        className="lg:col-span-2"
      />
      <div className="mt-7 lg:mt-12">
        <p className="max-w-[30rem] text-lg leading-7 text-muted-foreground">
          Every line of Astraa is open source under the MIT licence.{" "}
          <strong className="font-semibold text-foreground">
            Fix a bug, add a tool, or fork the whole thing
          </strong>{" "}
          and make it yours.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={PRIMARY_ACTION}
          >
            <Github aria-hidden="true" className="size-4 text-[#ffda4b]" />
            Star on GitHub
          </a>
          <a
            href={`${GITHUB_REPO_URL}/issues`}
            target="_blank"
            rel="noopener noreferrer"
            className={SECONDARY_ACTION}
          >
            <Bug aria-hidden="true" className="size-4" />
            Report an issue
          </a>
        </div>

        <h3
          ref={contributorsHeading}
          tabIndex={-1}
          className="mt-14 scroll-mt-24 text-lg font-semibold leading-7 sm:text-xl"
        >
          People who already did
        </h3>
        <div className={cn("mt-3 space-y-3", contributors.length > 0 && "sr-only")}>
          <p role="status" className="text-sm text-muted-foreground">
            {status === "loading" && "Loading contributors…"}
            {status === "unavailable" && "Could not load contributors from GitHub."}
            {status === "loaded" && (contributors.length > 0
              ? `${contributors.length} contributors loaded.`
              : "Nobody yet. The first spot is yours.")}
          </p>
          {status === "unavailable" && (
            <Button type="button" size="lg" variant="outline" onClick={retryContributors}>
              Retry loading contributors
            </Button>
          )}
        </div>
        {contributors.length > 0 && (
          <ul className="mt-4 flex flex-wrap items-center gap-2">
            {contributors.slice(0, SHOWN_CONTRIBUTORS).map((contributor) => (
              <li key={contributor.id}>
                <a
                  href={contributor.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${contributor.login} on GitHub`}
                  title={contributor.login}
                  className={cn(
                    "block rounded-full focus-visible:outline motion-safe:transition-transform",
                    "motion-safe:hover:-translate-y-1",
                  )}
                >
                  <ContributorAvatar
                    name={contributor.login}
                    imageUrl={contributor.avatar_url}
                    className="size-12 border border-border text-sm"
                  />
                </a>
              </li>
            ))}
            {contributors.length > SHOWN_CONTRIBUTORS && (
              <li className="px-2 text-sm font-semibold text-muted-foreground">
                +{contributors.length - SHOWN_CONTRIBUTORS} more
              </li>
            )}
          </ul>
        )}
      </div>

      <div className="mt-16 lg:mt-12">
        <h3 className="text-lg font-semibold leading-7 sm:text-xl">Getting Started</h3>
        <ol className="mt-4 divide-y divide-border border-y border-border">
          {STEPS.map(({ title, detail }, index) => (
            <li key={title} className="grid grid-cols-[2.5rem_minmax(0,1fr)] py-5">
              <span aria-hidden="true" className="font-mono text-base leading-6 text-primary">
                {index + 1}
              </span>
              <div>
                <p className="text-base font-semibold leading-6">{title}</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{detail}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-[18rem] text-sm leading-6 text-muted-foreground">
            Servers cost money. If Astraa saved you a tab,{" "}
            <strong className="font-semibold text-foreground">you can chip in.</strong>
          </p>
          <iframe
            src="https://github.com/sponsors/puri-adityakumar/button"
            title="Sponsor astraa"
            height="32"
            width="114"
            loading="lazy"
            style={{ border: 0, borderRadius: "6px" }}
          />
        </div>
      </div>
    </section>
  );
}
