import { ThemeProvider } from "@/components/theme-provider";
import { Navigation } from "@/components/navigation";
import { SiteFooter } from "@/components/site-footer";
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
        <main id="main-content" className="relative flex-1 w-full" tabIndex={-1}>
          <PageTransition type="fade">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-12">
              {children}
            </div>
          </PageTransition>
        </main>
        <SiteFooter />
      </div>
    </ThemeProvider>
  );
}
