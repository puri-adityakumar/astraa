const CODE_LINE = "[data-snippet-code-text] > pre > span";
const CAPTURE_TOKEN = "data-snippet-export-token";

export function groupCaptureTokens(target: HTMLElement): {
  skip: (node: Node) => boolean;
  restore: (clone: HTMLElement) => void;
} | undefined {
  const preview = target.querySelector("[data-snippet-code-text] > pre");
  if (!preview || getComputedStyle(preview).whiteSpace !== "pre") return undefined;
  const ids = new Map<string, number>();
  const duplicates = new WeakSet<Node>();
  let shared = false;
  const lines = Array.from(target.querySelectorAll(CODE_LINE), (line) => {
    const spans = Array.from(line.children);
    if (!spans.every((span): span is HTMLSpanElement =>
      span instanceof HTMLSpanElement && span.children.length === 0)) return [];
    return spans.map((token) => {
      const gutter = token.getAttribute("aria-hidden") === "true";
      const key = JSON.stringify([gutter, token.className, token.style.cssText]);
      let id = ids.get(key);
      if (id === undefined) {
        id = ids.size;
        ids.set(key, id);
        token.setAttribute(CAPTURE_TOKEN, String(id));
      } else {
        duplicates.add(token);
        shared = true;
      }
      return { id, gutter, text: token.textContent };
    });
  });

  return {
    skip: (node) => duplicates.has(node),
    restore: (clone) => {
      if (!shared) return;
      const templates = new Map<string, HTMLElement>();
      const sheet = clone.ownerDocument.createElement("style");
      sheet.textContent = Array.from(
        clone.querySelectorAll<HTMLElement>(`[${CAPTURE_TOKEN}]`),
        (token) => {
          const id = token.getAttribute(CAPTURE_TOKEN)!;
          const rule = `[${CAPTURE_TOKEN}="${id}"]{${token.style.cssText}}`;
          token.removeAttribute("style");
          token.remove();
          templates.set(id, token);
          return rule;
        },
      ).join("\n");
      clone.prepend(sheet);
      clone.querySelectorAll(CODE_LINE).forEach((line, index) => {
        for (const { id, gutter, text } of lines[index] ?? []) {
          const span = templates.get(String(id))!.cloneNode(false);
          span.textContent = text;
          if (gutter) line.prepend(span);
          else line.append(span);
        }
      });
    },
  };
}
