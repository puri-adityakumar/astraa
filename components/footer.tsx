import { Github, Send } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import type { FooterVariant } from "@/lib/web/footer";
import { GITHUB_REPO_URL } from "@/lib/web/github";
import { Logo } from "@/components/logo";

function XMark({ className }: { className?: string }): React.JSX.Element {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path
        d={
          "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68" +
          "l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
        }
      />
    </svg>
  );
}

const SOCIAL_LINKS = [
  {
    href: "https://x.com/astraadottech",
    label: "astraa on X",
    icon: <XMark className="size-3.5" />,
  },
  {
    href: "https://t.me/astraadottech",
    label: "astraa on Telegram",
    icon: <Send aria-hidden="true" className="size-4" />,
  },
  {
    href: GITHUB_REPO_URL,
    label: "astraa on GitHub",
    icon: <Github aria-hidden="true" className="size-4" />,
  },
];

const EXTERNAL_LINKS = [
  { href: "https://astraa.notion.site/roadmap", label: "roadmap" },
  { href: "https://astraa.notion.site/changelog", label: "changelog" },
];

const TEXT_LINK = cn(
  "inline-flex items-center min-h-touch text-muted-foreground rounded-sm transition-colors",
  "hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
);

interface FooterProps {
  variant?: FooterVariant;
}

export function Footer({ variant = "full" }: FooterProps): React.JSX.Element {
  const isCompact = variant === "compact";

  return (
    <footer className="w-full">
      <div
        className={cn(
          "mx-auto max-w-7xl px-4 pb-3 sm:px-6 lg:px-8",
          isCompact ? "pt-2" : "pt-6",
        )}
      >
        {!isCompact && (
          <div className="flex items-center justify-between gap-4 pb-2">
            <Logo compact />
            <ul className="flex items-center -mr-1">
              {SOCIAL_LINKS.map(({ href, label, icon }) => (
                <li key={href}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className={cn(
                      "group inline-grid size-11 place-items-center rounded-full",
                      "focus-visible:outline-none",
                    )}
                  >
                    <span
                      className={cn(
                        "grid place-items-center size-9 text-muted-foreground",
                        "rounded-full border border-border transition-colors",
                        "group-hover:border-foreground/30 group-hover:bg-muted",
                        "group-hover:text-foreground group-focus-visible:ring-2",
                        "group-focus-visible:ring-ring",
                      )}
                    >
                      {icon}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div
          className={cn(
            "flex flex-col pt-1 text-xs border-t border-border",
            "sm:flex-row sm:items-center sm:justify-between",
          )}
        >
          <div className="flex flex-wrap items-center gap-x-6">
            <span className="inline-flex min-h-touch items-center text-muted-foreground">
              &copy; {new Date().getFullYear()} Astraa
            </span>
            <a href="mailto:contact@astraa.tech" className={TEXT_LINK}>
              contact@astraa.tech
            </a>
          </div>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap items-center gap-x-6">
              {EXTERNAL_LINKS.map(({ href, label }) => (
                <li key={href}>
                  <a href={href} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
                    {label}
                  </a>
                </li>
              ))}
              <li>
                <Link href="/privacy" className={TEXT_LINK}>
                  privacy
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
