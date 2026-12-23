import { createHighlighterCore, type HighlighterCore } from "shiki/core";
import { createOnigurumaEngine } from "shiki/engine/oniguruma";
import darkTheme from "shiki/themes/github-dark.mjs";
import lightTheme from "shiki/themes/github-light.mjs";

const LANGUAGES = {
  javascript: () => import("shiki/langs/javascript.mjs"),
  typescript: () => import("shiki/langs/typescript.mjs"),
  python: () => import("shiki/langs/python.mjs"),
  bash: () => import("shiki/langs/bash.mjs"),
  json: () => import("shiki/langs/json.mjs"),
};
type Language = keyof typeof LANGUAGES | "markdown" | "text";
type Theme = "github-dark" | "github-light";

let highlighter: Promise<HighlighterCore> | undefined;
const loaded = new Map<Language, Promise<void>>();
const cache = new Map<string, string>();
const CACHE_LIMIT = 512;
const CACHE_SIZE_LIMIT = 1024 * 1024;
const ENTRY_SIZE_LIMIT = 32 * 1024;
let cacheSize = 0;

function getHighlighter(): Promise<HighlighterCore> {
  return highlighter ??= createHighlighterCore({
    engine: createOnigurumaEngine(import("shiki/wasm")),
    themes: [darkTheme, lightTheme],
  });
}

function resolveLanguage(language: string): Language {
  return language === "markdown" || Object.hasOwn(LANGUAGES, language)
    ? language as Language
    : "text";
}

function loadLanguage(lang: Language): Promise<void> | undefined {
  if (lang === "text") return;
  const existing = loaded.get(lang);
  if (existing) return existing;
  const loading = lang === "markdown"
    ? Promise.all([
        getHighlighter(),
        import("shiki/langs/markdown.mjs"),
        ...Object.keys(LANGUAGES).map((embedded) => loadLanguage(resolveLanguage(embedded))),
      ]).then(([hl, grammar]) => hl.loadLanguage(grammar.default))
    : Promise.all([getHighlighter(), LANGUAGES[lang]()])
      .then(([hl, grammar]) => hl.loadLanguage(grammar.default));
  loaded.set(lang, loading);
  void loading.catch(() => loaded.delete(lang));
  return loading;
}

export async function highlightMarkdownCode(
  code: string,
  language: string,
  theme: Theme,
): Promise<string> {
  const lang = resolveLanguage(language);
  const key = highlightKey(code, lang, theme);
  const [hl] = await Promise.all([getHighlighter(), loadLanguage(lang)]);

  if (key !== null) {
    const cached = cache.get(key);
    if (cached !== undefined) return cached;
  }
  const html = hl.codeToHtml(code, { lang, theme });
  if (key !== null && key.length + html.length <= ENTRY_SIZE_LIMIT) {
    cache.set(key, html);
    cacheSize += key.length + html.length;
    while (cache.size > CACHE_LIMIT || cacheSize > CACHE_SIZE_LIMIT) {
      const oldest = cache.entries().next().value;
      if (!oldest) break;
      cache.delete(oldest[0]);
      cacheSize -= oldest[0].length + oldest[1].length;
    }
  }
  return html;
}

function highlightKey(code: string, lang: Language, theme: Theme): string | null {
  return code.length <= ENTRY_SIZE_LIMIT ? `${lang}:${theme}:${code}` : null;
}

export function getCachedMarkdownCode(
  code: string,
  language: string,
  theme: Theme,
): string | undefined {
  const key = highlightKey(code, resolveLanguage(language), theme);
  return key === null ? undefined : cache.get(key);
}
