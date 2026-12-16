import type { MatchResult } from "./types";

type Segment =
  | { kind: "text"; text: string }
  | { kind: "match"; matchId: number; match: MatchResult };

export function buildHighlightSegments(text: string, matches: MatchResult[]): Segment[] {
  const sorted = matches
    .map((match, matchId) => ({ match, matchId }))
    .sort((a, b) => a.match.index - b.match.index);

  const segments: Segment[] = [];
  let cursor = 0;
  for (const { match, matchId } of sorted) {
    const { index, length } = match;
    if (index < cursor || index + length > text.length) continue;
    if (index > cursor) segments.push({ kind: "text", text: text.slice(cursor, index) });
    segments.push({ kind: "match", matchId, match });
    cursor = index + length;
  }
  if (cursor < text.length) segments.push({ kind: "text", text: text.slice(cursor) });
  return segments;
}
