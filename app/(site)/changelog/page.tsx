import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { socialImage, twitterCard } from "@/lib/social-preview";

import { latestReleasedVersion, parseChangelog } from "@/lib/web/changelog";
import { ChangelogClient } from "@/components/changelog/changelog-client";

const description = "Release history, new tools, improvements, and fixes across Astraa.";

export const metadata: Metadata = {
  title: "Changelog",
  description,
  openGraph: {
    images: [socialImage],
    title: "Changelog",
    description,
    url: "/changelog",
  },
  twitter: {
    ...twitterCard,
    title: "Changelog",
    description,
  },
  alternates: { canonical: "/changelog" },
};

export default function ChangelogPage(): React.JSX.Element {
  const filePath = join(process.cwd(), "CHANGELOG.md");
  const releases = parseChangelog(readFileSync(filePath, "utf8"));
  const latest = latestReleasedVersion(releases);

  return (
    <article
      aria-labelledby="changelog-title"
      className="mx-auto max-w-5xl pb-10 pt-24 sm:pb-14 sm:pt-28"
    >
      <header className="border-b border-border pb-6 sm:pb-8">
        <p className="font-mono text-xs font-medium uppercase tracking-widest text-primary">
          Astraa / Releases
        </p>
        <h1 id="changelog-title" className="mt-3 text-4xl font-bold tracking-tight sm:text-6xl">
          Changelog
        </h1>
        {latest && (
          <p className="mt-4 font-mono text-xs text-muted-foreground">
            Latest release: v{latest.version}
          </p>
        )}
      </header>

      <ChangelogClient releases={releases} />
    </article>
  );
}
