import type { ReactNode } from "react";
import type { Metadata, ResolvingMetadata } from "next";
import { cookies } from "next/headers";
import { GeistPixelSquare } from "@/lib/fonts/geist-pixel";
import {
  DEFAULT_TERM_THEME,
  TERM_THEME_COOKIE_NAME,
  parseTermTheme,
} from "@/lib/terminal/cookies";
import { schemeCss } from "@/lib/terminal/theme-css";
import { TerminalThemeProvider } from "@/components/terminal/terminal-theme";
import "./terminal.css";

export async function generateMetadata(
  _props: LayoutProps<"/terminal">,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  return { icons: { ...(await parent).icons, icon: [] } };
}

/**
 * Terminal-only layout: loads the Geist Pixel Square font (legacy pages never
 * request it), reads the astraa_term_theme cookie server-side so the scheme
 * attribute and colours render with the first byte (no flash), and scopes the
 * html dark class to the active scheme via next-themes.
 */
export default async function TerminalLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cookieStore = await cookies();
  const saved = cookieStore.get(TERM_THEME_COOKIE_NAME)?.value;
  const theme = parseTermTheme(saved ?? DEFAULT_TERM_THEME);

  return (
    <div
      data-flavour="terminal"
      data-term-theme={theme}
      className={GeistPixelSquare.variable}
    >
      <style dangerouslySetInnerHTML={{ __html: schemeCss() }} />
      <TerminalThemeProvider initialTheme={theme}>
        {children}
      </TerminalThemeProvider>
    </div>
  );
}
