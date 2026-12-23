import './globals.css';
import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { Toaster } from "@/components/ui/toaster";
import { ToolsProvider } from '@/lib/tools-context';
import { ActivityProvider } from '@/lib/activity-tracker';
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { TooltipProvider } from "@/components/ui/tooltip"
import { ReplayGuard } from "@/components/replay-guard";
import { PresenceProvider } from "@/components/presence-provider";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.astraa.tech"),
  title: {
    default: "Astraa - Free Online Utility Tools for Developers & Creators",
    template: "%s | Astraa",
  },
  description:
    "Use free browser tools for calculations, editing and conversion, or take a break with an "
    + "arcade game or puzzle. No signup required.",
  creator: "Aditya Kumar",
  keywords: [
    "utility tools",
    "developer tools",
    "online tools",
    "free tools",
    "calculator",
    "converter",
    "generator",
    "markdown viewer",
    "markdown editor",
    "browser tools",
  ],
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/assets/astraa_icon_32.png", sizes: "32x32", type: "image/png" },
      { url: "/assets/astraa_icon_192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: { url: "/assets/astraa_icon_180.png", sizes: "180x180", type: "image/png" },
  },
  robots: {
    index: true,
    follow: true,
    "max-image-preview": "large" as const,
    "max-snippet": -1,
    "max-video-preview": -1,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://www.astraa.tech",
    siteName: "Astraa",
    title: "Astraa - Free Online Utility Tools",
    description:
      "Free browser tools, arcade games and puzzles. No signup required.",
    images: [
      {
        url: "/assets/astraa_banner.jpg",
        width: 1200,
        height: 630,
        alt: "Astraa - Free utility tools suite for developers and creators",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    creator: "@adityawaslost",
    title: "Astraa - Free Online Utility Tools",
    description: "Free browser tools, arcade games and puzzles.",
    images: ["/assets/astraa_banner.jpg"],
  },
  alternates: {
    canonical: "https://www.astraa.tech",
  },
  verification: {
    google: "K3dnShfyPnbR7ZmBYsPTffM4BNv8F3IFSfQ2Mp1_UGs",
    other: { "msvalidate.01": "FD086326818E5E4305514B1A1379C444" },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${GeistSans.variable} ${GeistMono.variable} font-sans`}
        suppressHydrationWarning
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              {
                "@context": "https://schema.org",
                "@type": "Organization",
                "name": "Astraa",
                "url": "https://www.astraa.tech",
                "logo": "https://www.astraa.tech/assets/astraa_icon_512.png",
                "sameAs": [
                  "https://github.com/puri-adityakumar/astraa",
                  "https://x.com/adityawaslost",
                ],
              },
              {
                "@context": "https://schema.org",
                "@type": "WebApplication",
                "name": "Astraa",
                "description":
                  "Browser-based utility toolkit for developers and creators",
                "url": "https://www.astraa.tech",
                "applicationCategory": "UtilityApplication",
                "operatingSystem": "Web",
                "datePublished": "2025-01-01",
                "dateModified": new Date().toISOString().split("T")[0],
                "offers": {
                  "@type": "Offer",
                  "price": "0",
                  "priceCurrency": "USD",
                },
              },
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                "name": "Astraa",
                "url": "https://www.astraa.tech",
                "potentialAction": {
                  "@type": "SearchAction",
                  "target":
                    "https://www.astraa.tech/explore?q={search_term_string}",
                  "query-input": "required name=search_term_string",
                },
              },
            ]),
          }}
        />
        <TooltipProvider>
          <ToolsProvider>
            <ActivityProvider>
              <PresenceProvider>{children}</PresenceProvider>
              <ReplayGuard />
              <Toaster />
              {process.env.NODE_ENV === "production" && (
                <>
                  <Analytics />
                  <SpeedInsights />
                </>
              )}
            </ActivityProvider>
          </ToolsProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
