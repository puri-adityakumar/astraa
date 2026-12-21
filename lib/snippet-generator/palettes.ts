import type { ThemeRegistrationRaw } from "shiki";

type Palette = {
  bg: string;
  fg: string;
  keyword: string;
  string: string;
  value: string;
  name: string;
  comment: string;
};

const PALETTES: Record<string, Palette> = {
  "clear-ink": {
    bg: "#fbfbfd", fg: "#242833", keyword: "#6236a4", string: "#286345",
    value: "#8a4728", name: "#29518b", comment: "#596273",
  },
  survey: {
    bg: "#111d32", fg: "#e2ebfc", keyword: "#9cc5ff", string: "#a9ebdd",
    value: "#ffc080", name: "#aac9ff", comment: "#a4b4cc",
  },
  margin: {
    bg: "#fff6e3", fg: "#3e2f2b", keyword: "#9b3444", string: "#526236",
    value: "#815129", name: "#345d75", comment: "#6c5e4d",
  },
  afterglow: {
    bg: "#241f26", fg: "#f6ece7", keyword: "#ff9e85", string: "#cbe5a4",
    value: "#ffd396", name: "#e9b4df", comment: "#c0abb8",
  },
};

export function snippetTheme(id: string): ThemeRegistrationRaw | undefined {
  const p = PALETTES[id];
  if (!p) return undefined;
  return {
    name: id,
    type: id === "clear-ink" || id === "margin" ? "light" : "dark",
    colors: { "editor.background": p.bg, "editor.foreground": p.fg },
    settings: [
      { settings: { foreground: p.fg, background: p.bg } },
      { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: p.comment } },
      {
        scope: ["keyword", "storage", "constant.language", "support.type", "keyword.operator"],
        settings: { foreground: p.keyword },
      },
      { scope: ["string", "markup.inline.raw"], settings: { foreground: p.string } },
      {
        scope: ["constant.numeric", "constant.character", "constant.other", "variable.parameter"],
        settings: { foreground: p.value },
      },
      {
        scope: ["entity.name", "support.function", "variable.function", "meta.function-call", "tag"],
        settings: { foreground: p.name },
      },
    ],
  };
}
