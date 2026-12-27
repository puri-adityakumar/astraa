import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import ChangelogPage from "@/app/(site)/changelog/page";

import {
  formatReleaseDate,
  formatShortReleaseDate,
  groupReleasesByMajor,
  latestReleasedVersion,
  parseChangelog,
  parseInlineMarkdown,
  releaseAnchorId,
} from "./changelog";

describe("parseChangelog", () => {
  it("parses Keep a Changelog releases, sections, and wrapped bullets", () => {
    const md = [
      "# Changelog",
      "",
      "Intro paragraph.",
      "",
      "## [Unreleased]",
      "",
      "### Added",
      "- Dedicated `/changelog` page",
      "  backed by `CHANGELOG.md`.",
      "",
      "## [1.2.1] - 2026-12-16",
      "",
      "### Added",
      "- Foldout design system.",
      "",
      "### Fixed",
      "- SQL parser edge cases.",
      "",
      "### Security",
      "- Added CSP headers.",
      "",
      "[unreleased]: https://github.com/puri-adityakumar/astraa",
    ].join("\n");

    const releases = parseChangelog(md);
    expect(releases).toHaveLength(2);

    expect(releases[0]).toEqual({
      id: "unreleased",
      version: "Unreleased",
      date: null,
      unreleased: true,
      sections: [
        {
          category: "Added",
          items: ["Dedicated `/changelog` page backed by `CHANGELOG.md`."],
        },
      ],
    });

    expect(releases[1]).toEqual({
      id: "v1-2-1",
      version: "1.2.1",
      date: "2026-12-16",
      unreleased: false,
      sections: [
        { category: "Added", items: ["Foldout design system."] },
        { category: "Fixed", items: ["SQL parser edge cases."] },
        { category: "Security", items: ["Added CSP headers."] },
      ],
    });
  });

  it("omits an empty Unreleased section and empty categories", () => {
    const md = [
      "## [Unreleased]",
      "",
      "### Added",
      "",
      "## [1.0.1] - 2026-01-06",
      "",
      "### Added",
      "- Initial release.",
      "",
      "### Removed",
      "",
    ].join("\n");

    const releases = parseChangelog(md);
    expect(releases).toHaveLength(1);
    expect(releases[0]?.version).toBe("1.0.1");
    expect(releases[0]?.sections).toHaveLength(1);
  });

  it("finds the latest versioned release even when Unreleased is present", () => {
    const releases = parseChangelog(
      [
        "## [Unreleased]",
        "### Added",
        "- Upcoming item.",
        "## [1.2.1] - 2026-12-16",
        "### Fixed",
        "- Bug fix.",
      ].join("\n"),
    );

    expect(latestReleasedVersion(releases)?.version).toBe("1.2.1");
  });

  it("parses the repository CHANGELOG.md cleanly", () => {
    const fileUrl = new URL("../../CHANGELOG.md", import.meta.url);
    const releases = parseChangelog(readFileSync(fileUrl, "utf8"));
    expect(releases.length).toBeGreaterThanOrEqual(8);

    const latest = latestReleasedVersion(releases);
    expect(latest?.version).toBe("2.1.0");
    expect(latest?.date).toBe("2026-12-27");

    for (const release of releases) {
      expect(release.sections.length).toBeGreaterThan(0);
      if (!release.unreleased) {
        expect(release.version).toMatch(/^\d+\.\d+\.\d+$/);
        expect(release.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });
});

describe("releaseAnchorId", () => {
  it("normalizes semver and Unreleased headings into URL-safe anchor IDs", () => {
    expect(releaseAnchorId("Unreleased")).toBe("unreleased");
    expect(releaseAnchorId("1.2.1")).toBe("v1-2-1");
    expect(releaseAnchorId("v2.0.0-beta.1")).toBe("v2-0-0-beta-1");
  });
});

describe("release date formatting", () => {
  it("formats ISO dates in UTC without timezone drift", () => {
    expect(formatReleaseDate("2026-01-06")).toBe("January 6, 2026");
    expect(formatReleaseDate("2026-12-16")).toBe("December 16, 2026");
    expect(formatShortReleaseDate("2026-10-21")).toBe("Oct 2026");
  });

  it("returns invalid date strings unchanged", () => {
    expect(formatReleaseDate("2026-02-30")).toBe("2026-02-30");
    expect(formatShortReleaseDate("not-a-date")).toBe("not-a-date");
  });
});

describe("parseInlineMarkdown", () => {
  it("parses inline code and safe links", () => {
    expect(
      parseInlineMarkdown(
        "Visit `/changelog` or [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).",
      ),
    ).toEqual([
      { type: "text", value: "Visit " },
      { type: "code", value: "/changelog" },
      { type: "text", value: " or " },
      {
        type: "link",
        label: "Keep a Changelog",
        href: "https://keepachangelog.com/en/1.1.0/",
      },
      { type: "text", value: "." },
    ]);
  });

  it("treats unsafe and protocol-relative link schemes as plain text", () => {
    expect(parseInlineMarkdown("Click [here](javascript:alert(1)).")).toEqual([
      { type: "text", value: "Click [here](javascript:alert(1))." },
    ]);
    expect(parseInlineMarkdown("See [host](//evil.example/path).")).toEqual([
      { type: "text", value: "See [host](//evil.example/path)." },
    ]);
  });
});

describe("groupReleasesByMajor", () => {
  it("groups releases into Upcoming and major version sections (Version 2, Version 1)", () => {
    const releases = parseChangelog(
      [
        "## [Unreleased]",
        "### Added",
        "- Next thing.",
        "## [2.1.0] - 2027-02-01",
        "### Added",
        "- Minor v2 update.",
        "## [2.0.0] - 2027-01-15",
        "### Added",
        "- Major v2 launch.",
        "## [1.2.1] - 2026-12-16",
        "### Fixed",
        "- Patch.",
        "## [1.0.1] - 2026-01-06",
        "### Added",
        "- Initial release.",
      ].join("\n"),
    );

    const groups = groupReleasesByMajor(releases);
    expect(groups.map((g) => [g.label, g.releases.map((r) => r.version)])).toEqual([
      ["Upcoming", ["Unreleased"]],
      ["Version 2", ["2.1.0", "2.0.0"]],
      ["Version 1", ["1.2.1", "1.0.1"]],
    ]);
  });
});

describe("ChangelogPage", () => {
  it("renders a grouped version menu and only the active release on initial render", () => {
    const html = renderToStaticMarkup(createElement(ChangelogPage));
    expect(html).toContain("<h1");
    expect(html).toContain("Changelog");
    expect(html).toContain("Latest release: v2.1.0");
    expect(html).toContain("six Arcade leaderboards");
    expect(html).toContain("A public X or Instagram handle is optional");
    expect(html).toContain("custom pixel characters");
    expect(html).not.toContain("estimated visitor total since tracking began");
    expect(html).toContain("Version 2");
    expect(html).toContain('href="#v2-1-0"');
    expect(html).toContain('href="#v2-0-1"');
    expect(html).toContain('href="#v2-0-0"');
    expect(html).toContain("Version 1");
    expect(html).toContain('href="#v1-2-1"');
    expect(html).toContain('aria-current="page"');
    expect(html.match(/<section\b/g)).toHaveLength(1);
    expect(html).not.toContain("Keep a Changelog");
    expect(html).not.toContain("Semantic Versioning");
    expect(html).not.toContain("View CHANGELOG.md on GitHub");
    expect(html).not.toContain("notion.site");
  });
});
