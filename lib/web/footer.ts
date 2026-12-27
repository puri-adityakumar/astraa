import { tools, type Tool } from "@/lib/tools";

export type FooterVariant = "full" | "compact";

export const FOOTER_ROUTES: readonly string[] = [
  "/",
  "/explore",
  "/tools",
  "/arcade",
  "/changelog",
  "/privacy",
];

const COMPACT_FOOTER_RE = /^\/(?:tools|arcade)\/[^/?#]+$/;

const RELATED_TOOLS: Record<string, string> = {
  "/tools/base64": "/tools/hash",
  "/tools/calculator": "/tools/units",
  "/tools/currency": "/tools/calculator",
  "/tools/hash": "/tools/base64",
  "/tools/image": "/tools/snippet-generator",
  "/tools/json": "/tools/regex",
  "/tools/markdown": "/tools/image",
  "/tools/regex": "/tools/json",
  "/tools/snippet-generator": "/tools/image",
  "/tools/sql": "/tools/snippet-generator",
  "/tools/text": "/tools/markdown",
  "/tools/units": "/tools/calculator",
};

function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

export function relatedTool(pathname: string): Tool | undefined {
  const target = RELATED_TOOLS[normalizePath(pathname)];
  return tools.find((tool) => tool.path === target && !tool.comingSoon);
}

export function footerVariant(pathname: string | null | undefined): FooterVariant | null {
  if (!pathname) return null;
  const normalized = normalizePath(pathname);
  if (FOOTER_ROUTES.includes(normalized)) return "full";
  if (COMPACT_FOOTER_RE.test(normalized)) return "compact";
  return null;
}
