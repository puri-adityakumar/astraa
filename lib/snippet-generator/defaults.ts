import type {
  BgPreset,
  ThemeOption,
  FontOption,
  LanguageOption,
  SnippetState,
  FrameFinish,
} from "./types";

const MESH_AURORA_CSS =
  "radial-gradient(at 0% 0%, #ff006e 0%, transparent 50%), " +
  "radial-gradient(at 100% 100%, #3a86ff 0%, transparent 50%), #0d1117";

const MESH_CANDY_CSS =
  "radial-gradient(at 20% 80%, #ffafbd 0%, transparent 50%), " +
  "radial-gradient(at 80% 20%, #ffc3a0 0%, transparent 50%), #fff5e1";

const MESH_ARCTIC_CSS =
  "radial-gradient(at 50% 0%, #a1c4fd 0%, transparent 60%), " +
  "radial-gradient(at 50% 100%, #c2e9fb 0%, transparent 60%), #e0f2fe";

export const BG_PRESETS: BgPreset[] = [
  { id: "muted",       name: "Surface",  css: "linear-gradient(135deg, #2a2733 0%, #1d1c26 100%)" },
  { id: "violet",      name: "Violet",   css: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)" },
  { id: "sunset",      name: "Sunset",   css: "linear-gradient(135deg, #ff6b6b 0%, #feca57 100%)" },
  { id: "ocean",       name: "Ocean",    css: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)" },
  { id: "forest",      name: "Forest",   css: "linear-gradient(135deg, #134e5e 0%, #71b280 100%)" },
  { id: "rose",        name: "Rose",     css: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)" },
  { id: "midnight",    name: "Midnight", css: "linear-gradient(135deg, #2c3e50 0%, #4a00e0 100%)" },
  { id: "mesh-aurora", name: "Aurora",   css: MESH_AURORA_CSS },
  { id: "mesh-candy",  name: "Candy",    css: MESH_CANDY_CSS },
  { id: "mesh-arctic", name: "Arctic",   css: MESH_ARCTIC_CSS },
  { id: "solid-zinc",  name: "Zinc",     css: "#18181b" },
  { id: "solid-paper", name: "Paper",    css: "#fafaf9" },
  { id: "solid-brand", name: "Astraa",   css: "hsl(var(--primary))" },
  { id: "studio-mat", name: "Studio", css: "#dce0e8" },
  { id: "blueprint-mat", name: "Blueprint", css: [
    "linear-gradient(90deg, #eef4ff30 1px, transparent 1px) 0 0 / 26px 26px",
    "linear-gradient(#eef4ff30 1px, transparent 1px) 0 0 / 26px 26px",
    "#253e70",
  ].join(", ") },
  { id: "editorial-mat", name: "Editorial", css:
    "repeating-linear-gradient(0deg, #c6a78445 0 1px, transparent 1px 29px), #e9d8bd" },
  { id: "signal-mat", name: "Signal", css:
    "linear-gradient(155deg, #422b26 0%, #261e22 58%, #221a1e 100%)" },
];

export const THEMES: ThemeOption[] = [
  { id: "github-dark",        name: "GitHub Dark" },
  { id: "github-light",       name: "GitHub Light" },
  { id: "dracula",            name: "Dracula" },
  { id: "one-dark-pro",       name: "One Dark Pro" },
  { id: "nord",               name: "Nord" },
  { id: "tokyo-night",        name: "Tokyo Night" },
  { id: "catppuccin-mocha",   name: "Catppuccin Mocha" },
  { id: "monokai",            name: "Monokai" },
  { id: "solarized-dark",     name: "Solarized Dark" },
  { id: "clear-ink",          name: "Clear Ink" },
  { id: "survey",             name: "Survey" },
  { id: "margin",             name: "Margin" },
  { id: "afterglow",          name: "Afterglow" },
];

export const FONTS: FontOption[] = [
  { family: "JetBrains Mono", label: "JetBrains Mono" },
  { family: "Geist Mono",     label: "Geist Mono" },
  { family: "Fira Code",      label: "Fira Code" },
  { family: "IBM Plex Mono",  label: "IBM Plex Mono" },
];

export const LANGUAGES: LanguageOption[] = [
  { id: "typescript", name: "TypeScript" },
  { id: "javascript", name: "JavaScript" },
  { id: "python",     name: "Python" },
  { id: "go",         name: "Go" },
  { id: "rust",       name: "Rust" },
  { id: "java",       name: "Java" },
  { id: "c",          name: "C" },
  { id: "cpp",        name: "C++" },
  { id: "csharp",     name: "C#" },
  { id: "ruby",       name: "Ruby" },
  { id: "php",        name: "PHP" },
  { id: "swift",      name: "Swift" },
  { id: "kotlin",     name: "Kotlin" },
  { id: "html",       name: "HTML" },
  { id: "css",        name: "CSS" },
  { id: "json",       name: "JSON" },
  { id: "yaml",       name: "YAML" },
  { id: "sql",        name: "SQL" },
  { id: "bash",       name: "Bash" },
  { id: "markdown",   name: "Markdown" },
];

export const DEFAULT_CODE = `function greet(name: string) {
  return \`Hello, \${name}!\`;
}

console.log(greet("astraa"));`;

export const ASPECT_PRESETS = [
  { id: "twitter",  name: "Twitter 16:9", w: 1200, h: 675 },
  { id: "square",   name: "Square 1:1",   w: 1080, h: 1080 },
  { id: "linkedin", name: "LinkedIn",     w: 1200, h: 627 },
  { id: "story",    name: "Story 9:16",   w: 1080, h: 1920 },
];

export const MAX_SNIPPET_PADDING = 128;

export const FRAME_FINISHES = [
  { id: "classic", name: "Classic" },
  { id: "hairline", name: "Hairline" },
  { id: "inset", name: "Inset" },
  { id: "paper", name: "Paper edge" },
  { id: "signal", name: "Signal line" },
] as const satisfies readonly { id: FrameFinish; name: string }[];

type StylePreset = {
  id: string;
  name: string;
  description: string;
  settings: Pick<SnippetState, "background" | "theme" | "font" | "windowChrome" | "frameFinish" |
    "padding" | "lineNumbers" | "dropShadow">;
};

export const STYLE_PRESETS = [
  {
    id: "studio",
    name: "Studio",
    description: "Cool neutrals, numbered lines, and a fine border.",
    settings: {
      background: { kind: "preset", id: "studio-mat" },
      theme: "clear-ink",
      font: { family: "Geist Mono", size: 17 },
      windowChrome: "minimal",
      frameFinish: "hairline",
      padding: 29,
      lineNumbers: true,
      dropShadow: false,
    },
  },
  {
    id: "blueprint",
    name: "Blueprint",
    description: "A drafting grid with an inset navy code window.",
    settings: {
      background: { kind: "preset", id: "blueprint-mat" },
      theme: "survey",
      font: { family: "IBM Plex Mono", size: 16 },
      windowChrome: "minimal",
      frameFinish: "inset",
      padding: 40,
      lineNumbers: false,
      dropShadow: true,
    },
  },
  {
    id: "editorial",
    name: "Editorial",
    description: "Ruled stock, printed ink, and a square paper edge.",
    settings: {
      background: { kind: "preset", id: "editorial-mat" },
      theme: "margin",
      font: { family: "Fira Code", size: 16 },
      windowChrome: "none",
      frameFinish: "paper",
      padding: 32,
      lineNumbers: false,
      dropShadow: false,
    },
  },
  {
    id: "signal",
    name: "Signal",
    description: "A warm highlight over a dark, softly raised frame.",
    settings: {
      background: { kind: "preset", id: "signal-mat" },
      theme: "afterglow",
      font: { family: "JetBrains Mono", size: 18 },
      windowChrome: "macos",
      frameFinish: "signal",
      padding: 46,
      lineNumbers: false,
      dropShadow: true,
    },
  },
] as const satisfies readonly StylePreset[];

export const CLASSIC_STYLE_PRESETS = [
  {
    id: "classic-studio",
    name: "Classic Studio",
    description: "Neutral frame and numbered lines.",
    settings: {
      background: { kind: "solid", color: "#ededed" },
      theme: "github-light",
      font: { family: "Geist Mono", size: 14 },
      windowChrome: "minimal",
      frameFinish: "classic",
      padding: 20,
      lineNumbers: true,
      dropShadow: false,
    },
  },
  {
    id: "classic-cloud",
    name: "Classic Cloud",
    description: "Cool tones and a borderless code block.",
    settings: {
      background: { kind: "solid", color: "#e1eafb" },
      theme: "github-light",
      font: { family: "IBM Plex Mono", size: 14 },
      windowChrome: "none",
      frameFinish: "classic",
      padding: 16,
      lineNumbers: false,
      dropShadow: false,
    },
  },
  {
    id: "classic-editorial",
    name: "Classic Editorial",
    description: "Warm paper and a simple filename bar.",
    settings: {
      background: { kind: "solid", color: "#eee5d6" },
      theme: "github-light",
      font: { family: "IBM Plex Mono", size: 15 },
      windowChrome: "minimal",
      frameFinish: "classic",
      padding: 32,
      lineNumbers: false,
      dropShadow: false,
    },
  },
] as const satisfies readonly StylePreset[];

export const ALL_STYLE_PRESETS = [...STYLE_PRESETS, ...CLASSIC_STYLE_PRESETS] as const;

export const DEFAULT_STATE: SnippetState = {
  ...STYLE_PRESETS[0].settings,
  schemaVersion: 1,
  mode: "code",
  code: DEFAULT_CODE,
  language: "typescript",
  filename: "index.ts",
  aspect: { w: 1200, h: 675 },
  screenshotDataUrl: null,
};

export function currentStylePreset(state: SnippetState) {
  const { background, theme, font, windowChrome, frameFinish, padding, lineNumbers, dropShadow } =
    state;
  return ALL_STYLE_PRESETS.find(({ settings }) =>
    (settings.background.kind === "preset"
      ? background.kind === "preset" && background.id === settings.background.id
      : background.kind === "solid" && background.color.toLowerCase() === settings.background.color) &&
    theme === settings.theme &&
    font.family === settings.font.family && font.size === settings.font.size &&
    windowChrome === settings.windowChrome && frameFinish === settings.frameFinish &&
    padding === settings.padding && lineNumbers === settings.lineNumbers &&
    dropShadow === settings.dropShadow);
}
