"use client";

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ThemeProvider } from "@/components/theme-provider";
import {
  isTermTheme,
  serializeTermThemeCookie,
  TERM_THEME_COOKIE_NAME,
  type TermTheme,
} from "@/lib/terminal/cookies";
import { forcedThemeOf } from "@/lib/terminal/themes";

interface TerminalThemeContextValue {
  theme: TermTheme;
  setTheme: (theme: TermTheme) => void;
  setPreview: (theme: TermTheme | null) => void;
}

const TerminalThemeContext = createContext<TerminalThemeContextValue | null>(null);

/** The active terminal scheme and its setter (/theme and the picker share it). */
export function useTerminalTheme(): TerminalThemeContextValue {
  const value = useContext(TerminalThemeContext);
  if (!value) {
    throw new Error("useTerminalTheme must be used inside TerminalThemeProvider");
  }
  return value;
}

interface TerminalThemeProviderProps {
  /** Server-read astraa_term_theme value (garbage already parsed to auto). */
  initialTheme: TermTheme;
  children: ReactNode;
}

/**
 * Terminal-scoped scheme context around next-themes: switching schemes
 * updates the state, persists the cookie, flips the root's data-term-theme
 * attribute and re-forces the html class — all without a reload. The
 * provider never calls next-themes' setTheme, so its storage key (and the
 * legacy `theme` key) is never written.
 */
export function TerminalThemeProvider({
  initialTheme,
  children,
}: TerminalThemeProviderProps) {
  const [savedTheme, setThemeState] = useState<TermTheme>(() => {
    if (typeof document === "undefined") return initialTheme;
    const prefix = `${TERM_THEME_COOKIE_NAME}=`;
    const saved = document.cookie.split(/;\s*/).find((pair) => pair.startsWith(prefix));
    const value = saved?.slice(prefix.length);
    return isTermTheme(value) ? value : initialTheme;
  });
  const [preview, setPreview] = useState<TermTheme | null>(null);
  const theme = preview ?? savedTheme;

  const setTheme = useCallback((next: TermTheme) => {
    setThemeState(next);
    setPreview(null);
    document.cookie = serializeTermThemeCookie(next);
  }, []);

  useLayoutEffect(() => {
    document
      .querySelector("[data-flavour='terminal']")
      ?.setAttribute("data-term-theme", theme);
  }, [theme]);

  const value = useMemo(() => ({ theme, setTheme, setPreview }), [theme, setTheme]);

  return (
    <TerminalThemeContext.Provider value={value}>
      <ThemeProvider
        attribute="class"
        enableSystem
        defaultTheme="system"
        forcedTheme={forcedThemeOf(theme)}
        storageKey="astraa-terminal-theme"
      >
        {children}
      </ThemeProvider>
    </TerminalThemeContext.Provider>
  );
}
