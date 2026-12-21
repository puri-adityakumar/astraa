"use client";

import { usePathname } from "next/navigation";

import { games } from "@/lib/games";
import { ThemeProvider } from "@/components/theme-provider";
import { Navigation } from "@/components/navigation";
import { SiteFooter } from "@/components/site-footer";
import { SiteMain } from "@/components/site-main";
import { PageTransition } from "@/components/ui/page-transition";
import { SkipLink } from "@/components/skip-link";
import { WebDitherBackground } from "@/components/web-dither-background";

/**
 * Legacy site chrome (theme context, background, nav, main container, footer).
 * Full footer on home/directory/privacy; one-line footer on tools/games (lib/web/footer.ts).
 * Shared by app/(site)/layout.tsx and app/not-found.tsx so 404s keep the
 * standard look even though they render outside the (site) route group.
 */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (games.some((game) => game.path === path && !game.comingSoon)) {
    return <main id="main-content" tabIndex={-1}>{children}</main>;
  }

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <div
        data-flavour="legacy"
        className="relative isolate flex min-h-screen flex-col"
      >
        <WebDitherBackground />
        <SkipLink />
        <Navigation />
        <main
          id="main-content"
          className="relative flex w-full flex-1 flex-col"
          tabIndex={-1}
        >
          <PageTransition type="fade" className="flex flex-1 flex-col">
            <SiteMain>{children}</SiteMain>
          </PageTransition>
        </main>
        <SiteFooter />
      </div>
    </ThemeProvider>
  );
}
