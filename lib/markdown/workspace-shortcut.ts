type ShortcutEvent = Pick<
  KeyboardEvent,
  "key" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "isComposing" | "defaultPrevented"
>;

export function markdownWorkspaceShortcut(
  event: ShortcutEvent,
  editing: boolean,
): "fullscreen" | "save" | null {
  if (event.defaultPrevented || event.isComposing || event.shiftKey) return null;
  if (event.altKey && !event.ctrlKey && !event.metaKey && event.key === "Enter") {
    return "fullscreen";
  }
  if (editing && !event.altKey && event.ctrlKey !== event.metaKey
    && event.key.toLowerCase() === "s") {
    return "save";
  }
  return null;
}
