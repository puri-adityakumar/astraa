type SearchKey = Pick<
  KeyboardEvent,
  "key" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey" | "isComposing" | "defaultPrevented"
>;

export function searchShortcut(event: SearchKey): "toggle" | "focus" | null {
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.altKey ||
    event.shiftKey ||
    !(event.ctrlKey || event.metaKey)
  ) {
    return null;
  }

  if (event.key.toLowerCase() === "k") return "toggle";
  if (event.key === "/") return "focus";
  return null;
}
