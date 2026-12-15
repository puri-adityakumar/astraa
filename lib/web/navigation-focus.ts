export function focusDirectory(destination: string): void {
  document.getElementById("main-content")?.focus({ preventScroll: true });
  if (window.location.pathname === destination) {
    window.scrollTo({ top: 0, behavior: "instant" });
  }
}

export function restoreWebFocus(launcher: HTMLElement): void {
  if (!launcher.isConnected) return;

  const { width, height, top, bottom, left, right } = launcher.getBoundingClientRect();
  if (
    launcher !== document.body &&
    width > 0 && height > 0 &&
    top >= 0 && bottom <= window.innerHeight &&
    left >= 0 && right <= window.innerWidth
  ) {
    launcher.focus({ preventScroll: true });
    if (document.activeElement === launcher) return;
  }

  const scope = launcher.closest("[data-web-menu]") ?? document;
  const buttons = scope.querySelectorAll<HTMLElement>("[data-web-search], [data-open-menu]");
  const fallback = Array.from(buttons).find((button) => button.getClientRects().length > 0);
  fallback?.focus({ preventScroll: true });
}
