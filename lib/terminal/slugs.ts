/**
 * Tool slugs served by the terminal flavour, gated per milestone.
 * proxy.ts rewrites /tools/<slug> to the terminal only when the slug is
 * listed here; the terminal [tool] route uses the same list. Dependency-free
 * so the proxy bundle stays small.
 */
export const TERMINAL_TOOL_SLUGS = [
  "calculator",
  "units",
  "base64",
  "hash",
  "regex",
  "json",
  "password",
  "currency",
  "text",
  "sql",
] as const;

export const WEB_ONLY_TOOLS = [
  { slug: "image", label: "Image Resizer", aliases: ["img"] },
  { slug: "snippet-generator", label: "Code Snippet Generator", aliases: ["snippet", "snippets"] },
  { slug: "markdown", label: "Markdown Viewer", aliases: ["md"] },
  { slug: "latex", label: "LaTeX Editor", aliases: [] },
  { slug: "music", label: "Music (Lofi Focus Studio)", aliases: ["lofi"] },
] as const;

export type TerminalToolSlug = (typeof TERMINAL_TOOL_SLUGS)[number];

export function isTerminalToolSlug(slug: string): slug is TerminalToolSlug {
  return (TERMINAL_TOOL_SLUGS as readonly string[]).includes(slug);
}
