"use client";

/**
 * Retired by the terminal hybrid: every action (format, minify, repair, sort
 * keys, copy, download, upload) now lives in use-json-actions.ts and is
 * reachable through the command bar's chips, typed commands and F-keys — see
 * components/json/terminal/json-command-bar.tsx. The Ctrl/Cmd+S/M/K
 * shortcuts moved to useJsonShortcuts, mounted by the command bar. Kept as a
 * no-op export so existing mounts keep compiling while the frame lands.
 */
export function Toolbar() {
  return null;
}
