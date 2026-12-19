export const CHANGELOG_CATEGORIES = [
  "Added",
  "Changed",
  "Deprecated",
  "Removed",
  "Fixed",
  "Security",
] as const;

export type ChangelogCategory = (typeof CHANGELOG_CATEGORIES)[number];

export interface ChangelogSection {
  category: ChangelogCategory;
  items: string[];
}

export interface ChangelogRelease {
  id: string;
  version: string;
  date: string | null;
  unreleased: boolean;
  sections: ChangelogSection[];
}

export type InlineToken =
  | { type: "text"; value: string }
  | { type: "code"; value: string }
  | { type: "link"; label: string; href: string };

const RELEASE_HEADING_RE = /^## \[([^\]]+)\](?:\s*-\s*(\d{4}-\d{2}-\d{2}))?\s*$/;
const SECTION_HEADING_RE = /^### (Added|Changed|Deprecated|Removed|Fixed|Security)\s*$/;
const BULLET_RE = /^- (.+)$/;
const CONTINUATION_RE = /^\s{2,}(\S.*)$/;
const INLINE_TOKEN_RE = /`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;

const CATEGORY_SET: ReadonlySet<string> = new Set(CHANGELOG_CATEGORIES);

function isCategory(value: string): value is ChangelogCategory {
  return CATEGORY_SET.has(value);
}

function isSafeHref(href: string): boolean {
  if (href.startsWith("https://") || href.startsWith("http://")) return true;
  return href.startsWith("/") && !href.startsWith("//");
}

export function releaseAnchorId(version: string): string {
  const normalized = version.trim().toLowerCase();
  if (normalized === "unreleased") return "unreleased";
  const slug = normalized.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return slug.startsWith("v") ? slug : `v${slug}`;
}

export function parseChangelog(markdown: string): ChangelogRelease[] {
  const releases: ChangelogRelease[] = [];
  let currentRelease: ChangelogRelease | null = null;
  let currentSection: ChangelogSection | null = null;

  const commitSection = (): void => {
    if (currentRelease && currentSection && currentSection.items.length > 0) {
      currentRelease.sections.push(currentSection);
    }
    currentSection = null;
  };

  const commitRelease = (): void => {
    commitSection();
    if (currentRelease && currentRelease.sections.length > 0) {
      releases.push(currentRelease);
    }
    currentRelease = null;
  };

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trimEnd();

    const releaseMatch = RELEASE_HEADING_RE.exec(line);
    if (releaseMatch) {
      commitRelease();
      const rawVersion = releaseMatch[1]?.trim() ?? "";
      const rawDate = releaseMatch[2] ?? null;
      const unreleased = rawVersion.toLowerCase() === "unreleased";
      currentRelease = {
        id: releaseAnchorId(rawVersion),
        version: rawVersion,
        date: unreleased ? null : rawDate,
        unreleased,
        sections: [],
      };
      continue;
    }

    if (!currentRelease) continue;

    const sectionMatch = SECTION_HEADING_RE.exec(line);
    if (sectionMatch) {
      commitSection();
      const heading = sectionMatch[1] ?? "";
      if (isCategory(heading)) {
        currentSection = { category: heading, items: [] };
      }
      continue;
    }

    if (!currentSection) continue;

    const bulletMatch = BULLET_RE.exec(line);
    if (bulletMatch) {
      const item = bulletMatch[1]?.trim();
      if (item) currentSection.items.push(item);
      continue;
    }

    const continuationMatch = CONTINUATION_RE.exec(line);
    if (continuationMatch && currentSection.items.length > 0) {
      const lastIndex = currentSection.items.length - 1;
      const previous = currentSection.items[lastIndex];
      const extra = continuationMatch[1]?.trim();
      if (previous && extra) {
        currentSection.items[lastIndex] = `${previous} ${extra}`;
      }
    }
  }

  commitRelease();
  return releases;
}

export function latestReleasedVersion(
  releases: readonly ChangelogRelease[],
): ChangelogRelease | undefined {
  return releases.find((release) => !release.unreleased);
}

function parseIsoDate(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function formatReleaseDate(isoDate: string): string {
  const date = parseIsoDate(isoDate);
  if (!date) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatShortReleaseDate(isoDate: string): string {
  const date = parseIsoDate(isoDate);
  if (!date) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function pushText(tokens: InlineToken[], value: string): void {
  if (!value) return;
  const previous = tokens.at(-1);
  if (previous && previous.type === "text") {
    previous.value += value;
    return;
  }
  tokens.push({ type: "text", value });
}

export function parseInlineMarkdown(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(INLINE_TOKEN_RE)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      pushText(tokens, text.slice(lastIndex, start));
    }

    const codeText = match[1];
    const linkLabel = match[2];
    const linkHref = match[3];

    if (codeText !== undefined) {
      tokens.push({ type: "code", value: codeText });
    } else if (linkLabel !== undefined && linkHref !== undefined && isSafeHref(linkHref)) {
      tokens.push({ type: "link", label: linkLabel, href: linkHref });
    } else {
      pushText(tokens, match[0]);
    }

    lastIndex = start + match[0].length;
  }

  if (lastIndex < text.length) {
    pushText(tokens, text.slice(lastIndex));
  }

  return tokens;
}

export interface ChangelogVersionGroup {
  id: string;
  label: string;
  releases: ChangelogRelease[];
}

export function groupReleasesByMajor(
  releases: readonly ChangelogRelease[],
): ChangelogVersionGroup[] {
  const groups: ChangelogVersionGroup[] = [];
  const byId = new Map<string, ChangelogVersionGroup>();

  for (const release of releases) {
    let id: string;
    let label: string;
    if (release.unreleased) {
      id = "upcoming";
      label = "Upcoming";
    } else {
      const majorMatch = /^v?(\d+)\./i.exec(release.version);
      const major = majorMatch?.[1];
      id = major !== undefined ? `v${major}` : "other";
      label = major !== undefined ? `Version ${major}` : "Other";
    }

    let group = byId.get(id);
    if (!group) {
      group = { id, label, releases: [] };
      byId.set(id, group);
      groups.push(group);
    }
    group.releases.push(release);
  }

  return groups;
}
