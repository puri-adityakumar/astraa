/** Sprite reference for a tool or game's Foldout illustration, or null when it has none. */
export function foldoutHref(path: string): string | null {
  const [, section, slug] = path.split("/");
  if (!slug || (section !== "tools" && section !== "arcade")) return null;
  const sprite = section === "arcade" ? "games" : "tools";
  return `/assets/foldout/${sprite}.svg#${slug}`;
}
