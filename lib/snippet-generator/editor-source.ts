import type { HighlightResult } from "./types";

export type EditorSource = {
  code: string;
  language: string;
  theme: string;
};

export type HighlightSnapshot = EditorSource & { result: HighlightResult };

export function currentHighlight(
  source: EditorSource,
  snapshot: HighlightSnapshot | null,
): HighlightResult | null {
  if (
    snapshot?.code === source.code &&
    snapshot.language === source.language &&
    snapshot.theme === source.theme
  ) {
    return snapshot.result;
  }
  return null;
}
