import './globals.css';
import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { SITE_URL } from "@/lib/page-metadata";
import { socialImage, twitterCard } from "@/lib/social-preview";
import { Toaster } from "@/components/ui/toaster";
import { ToolsProvider } from '@/lib/tools-context';
import { ActivityProvider } from '@/lib/activity-tracker';
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { TooltipProvider } from "@/components/ui/tooltip"
import { ReplayGuard } from "@/components/replay-guard";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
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
    url: SITE_URL,
    siteName: "Astraa",
    title: "Astraa - Free Online Utility Tools",
    description:
      "Free browser tools, arcade games and puzzles. No signup required.",
    images: [socialImage],
  },
  twitter: {
    ...twitterCard,
    creator: "@adityawaslost",
    title: "Astraa - Free Online Utility Tools",
    description: "Free browser tools, arcade games and puzzles.",
  },
  alternates: {
    canonical: SITE_URL,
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
        <TooltipProvider>
          <ToolsProvider>
            <ActivityProvider>
              {children}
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
