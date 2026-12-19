export type FooterVariant = "full" | "compact";

export const FOOTER_ROUTES: readonly string[] = [
  "/",
  "/explore",
  "/tools",
  "/games",
  "/changelog",
  "/privacy",
];

const COMPACT_FOOTER_RE = /^\/(?:tools|games)\/[^/?#]+$/;

function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

export function footerVariant(pathname: string | null | undefined): FooterVariant | null {
  if (!pathname) return null;
  const normalized = normalizePath(pathname);
  if (FOOTER_ROUTES.includes(normalized)) return "full";
  if (COMPACT_FOOTER_RE.test(normalized)) return "compact";
  return null;
}
