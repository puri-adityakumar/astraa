"use client";

import { Github, Bug } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { GITHUB_REPO_URL } from "@/lib/web/github";
import { ContributorAvatar } from "@/components/contributor-avatar";
import { Button } from "@/components/ui/button";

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

export function ContributeSection() {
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
      className="mx-auto max-w-5xl scroll-mt-16 space-y-16 pb-12 pt-24"
    >
      {/* Header Section */}
      <div className="text-center space-y-4">
        <h2 id="contribute-heading" className="text-3xl font-bold tracking-tight sm:text-4xl">
          Contribute to <span className="font-logo">astraa</span>
        </h2>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          Built by developers, for developers. Help us shape the future of
          this open-source collection of tools.
        </p>
        <p className="text-sm text-muted-foreground max-w-2xl mx-auto">
          An open-source toolkit for your browser. Most tools work locally; features like
          exchange-rate lookups use online services.
        </p>
        <div className="mx-auto flex max-w-xs flex-col gap-3 pt-4
          sm:max-w-none sm:flex-row sm:justify-center">
          <Button asChild size="lg" className="rounded-full px-8">
            <Link
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Github className="mr-2 h-5 w-5" />
              Star on GitHub
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="rounded-full px-8"
          >
            <Link
              href="https://github.com/puri-adityakumar/astraa/issues"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Bug className="mr-2 h-5 w-5" />
              Report Issue
            </Link>
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          {contributors.length > 0
            ? `${contributors.length} contributors and growing`
            : "Join our growing community of contributors"}
        </p>

        <div className="pt-8 max-w-xl mx-auto space-y-6">
          <blockquote className="font-mono text-sm sm:text-base text-muted-foreground leading-relaxed italic">
            &quot;This was my first idea when I started coding. I wanted to
            build this, but back then I didn&apos;t have the skills. Now I
            do, so I made it happen.&quot;
          </blockquote>
          <div className="flex items-center justify-center gap-3">
            <div className="text-right leading-tight">
              <span className="text-sm font-semibold block">~ Aditya</span>
              <span className="text-xs text-muted-foreground block">
                Founder
              </span>
            </div>
            <Link
              href="https://github.com/puri-adityakumar"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Aditya on GitHub"
              className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted
                focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
            >
              <ContributorAvatar
                imageUrl="https://github.com/puri-adityakumar.png"
                name="Aditya"
                className="border border-border"
              />
            </Link>
          </div>
        </div>
      </div>

      {/* Top Contributors Section */}
      <div className="space-y-8">
        <h3
          ref={contributorsHeading}
          tabIndex={-1}
          className="scroll-mt-24 text-center text-2xl font-bold sm:text-3xl"
        >
          Top Contributors
        </h3>

        <div className={cn("space-y-3 text-center", contributors.length > 0 && "sr-only")}>
          <p role="status" className="text-sm text-muted-foreground">
            {status === "loading" && "Loading contributors…"}
            {status === "unavailable" && "Could not load contributors from GitHub."}
            {status === "loaded" && (contributors.length > 0
              ? `${contributors.length} contributors loaded.`
              : "No contributors yet. Be the first to contribute!")}
          </p>
          {status === "unavailable" && (
            <Button type="button" size="lg" variant="outline" onClick={retryContributors}>
              Retry loading contributors
            </Button>
          )}
        </div>

        {contributors.length > 0 && (
          <div className="flex flex-col items-center gap-6">
            {/* Overlapping Avatars */}
            <div className="flex items-center justify-center">
              <div className="flex -space-x-3">
                {contributors.slice(0, 4).map((contributor) => (
                  <Link
                    key={contributor.id}
                    href={contributor.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${contributor.login} on GitHub`}
                    title={contributor.login}
                    className="relative rounded-full hover:z-10 hover:opacity-90 focus-visible:z-10
                      focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <ContributorAvatar
                      name={contributor.login}
                      imageUrl={contributor.avatar_url}
                      className="size-14 border-4 border-background text-sm shadow-lg sm:size-16"
                    />
                  </Link>
                ))}
                {contributors.length > 4 && (
                  <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-foreground text-background border-4 border-background shadow-lg flex items-center justify-center font-semibold text-sm sm:text-base">
                    +{contributors.length - 4}
                  </div>
                )}
              </div>
            </div>

            {/* Contributor Names */}
            <div className="flex flex-wrap justify-center gap-x-4 text-sm text-muted-foreground">
              {contributors.slice(0, 5).map((contributor) => (
                <Link
                  key={contributor.id}
                  href={contributor.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 min-w-11 items-center justify-center break-all px-1
                    hover:text-foreground transition-colors"
                >
                  {contributor.login}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Getting Started Section */}
      <div className="space-y-8">
        <h3 className="text-2xl sm:text-3xl font-bold text-center">
          Getting Started
        </h3>

        <div className="max-w-2xl mx-auto space-y-6">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm">
              1
            </div>
            <div>
              <p className="font-medium">Star the repository</p>
              <p className="text-sm text-muted-foreground">
                Show your support and help us reach more developers.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm">
              2
            </div>
            <div>
              <p className="font-medium">
                Read CONTRIBUTING.md & Code of Conduct
              </p>
              <p className="text-sm text-muted-foreground">
                Understand our{" "}
                <Link
                  href="https://github.com/puri-adityakumar/astraa/blob/main/CONTRIBUTING.md"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-foreground hover:underline"
                >
                  contribution guidelines
                </Link>
                {" "}and{" "}
                <Link
                  href="https://github.com/puri-adityakumar/astraa/blob/main/CODE_OF_CONDUCT.md"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-foreground hover:underline"
                >
                  code of conduct
                </Link>
                {" "}before contributing.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm">
              3
            </div>
            <div>
              <p className="font-medium">
                Check the Issues tab or raise a new issue
              </p>
              <p className="text-sm text-muted-foreground">
                Find tasks to work on or report bugs and feature requests.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm">
              4
            </div>
            <div>
              <p className="font-medium">Reach out to us</p>
              <p className="text-sm text-muted-foreground">
                Connect with us on{" "}
                <Link
                  href="https://x.com/astraadottech"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-foreground hover:underline"
                >
                  X (formerly Twitter)
                </Link>
                {" "}or{" "}
                <Link
                  href="https://t.me/astraadottech"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-foreground hover:underline"
                >
                  Telegram
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Support Section */}
      <div className="text-center space-y-6">
        <p className="text-muted-foreground font-medium">
          Help support development and server costs
        </p>

        <div className="mx-auto flex max-w-md flex-wrap items-center gap-4 rounded-xl border
          bg-card/50 p-4 text-left shadow-sm backdrop-blur-sm transition-colors hover:bg-card/80">
          <div className="flex-1 basis-28">
            <p className="font-medium">
              Sponsor <span className="font-logo">astraa</span>
            </p>
            <p className="text-xs text-muted-foreground">
              Support open source work
            </p>
          </div>
          <div className="shrink-0">
            <iframe
              src="https://github.com/sponsors/puri-adityakumar/button"
              title="Sponsor astraa"
              height="32"
              width="114"
              style={{ border: 0, borderRadius: "6px" }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
