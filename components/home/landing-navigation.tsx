"use client";

import { Compass, Github, Home, Menu, Star, Wrench } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { useSiteStats } from "@/hooks/use-site-stats";
import { cn } from "@/lib/utils";
import { formatCount } from "@/lib/web/format-count";
import { GITHUB_REPO_URL } from "@/lib/web/github";
import { restoreWebFocus } from "@/lib/web/navigation-focus";
import { SearchButton, type SearchTriggerProps } from "@/components/command-menu";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { TryTerminalButton } from "@/components/try-terminal";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const MOBILE_LINKS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/tools", label: "Tools Arsenal", icon: Wrench },
];

function githubLabel(stars: number | null): string {
  return stars
    ? `astraa on GitHub, ${stars.toLocaleString("en-US")} stars`
    : "astraa on GitHub";
}

function StarCount({ stars, className }: { stars: number | null; className?: string }) {
  if (!stars) return null;
  return (
    <span className={cn("flex items-center gap-1.5 tabular-nums", className)}>
      <Star aria-hidden="true" className="size-4 fill-current text-[#3758de]" />
      {formatCount(stars)}
    </span>
  );
}

interface MobileMenuProps extends SearchTriggerProps {
  stars: number | null;
}

function MobileMenu({ onSearch, stars }: MobileMenuProps) {
  const trigger = useRef<HTMLButtonElement>(null);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          ref={trigger}
          variant="ghost"
          size="icon"
          className="lg:hidden"
          data-open-menu
          aria-label="Open menu"
        >
          <Menu aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent
        data-web-menu
        aria-describedby={undefined}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (trigger.current) restoreWebFocus(trigger.current);
        }}
        className={cn(
          "w-[calc(100%-2rem)] max-w-sm gap-2 rounded-lg bg-card p-4",
          "max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain",
          "[&>button:last-child]:right-2 [&>button:last-child]:top-2",
          "[&>button:last-child]:grid [&>button:last-child]:place-items-center",
        )}
      >
        <DialogTitle className="mb-2 pl-2">Menu</DialogTitle>
        <SearchButton onSearch={onSearch} />
        <nav aria-label="Mobile navigation" className="grid gap-1 landscape:grid-cols-2">
          {MOBILE_LINKS.map(({ href, label, icon: Icon }) => (
            <DialogClose asChild key={href}>
              <Button variant="ghost" className="justify-start gap-3 landscape:px-2" asChild>
                <Link href={href}>
                  <Icon aria-hidden="true" />
                  {label}
                </Link>
              </Button>
            </DialogClose>
          ))}
          <DialogClose asChild>
            <Button variant="ghost" className="justify-start gap-3 landscape:px-2" asChild>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={githubLabel(stars)}
              >
                <Github aria-hidden="true" />
                GitHub
                <StarCount stars={stars} className="ml-auto" />
              </a>
            </Button>
          </DialogClose>
          <TryTerminalButton
            className="justify-start gap-3 px-4 landscape:col-span-2 landscape:px-2"
          />
        </nav>
      </DialogContent>
    </Dialog>
  );
}

export function LandingNavigation({ onSearch }: SearchTriggerProps) {
  const [scrolled, setScrolled] = useState(false);
  const stars = useSiteStats()?.stars ?? null;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav
      aria-label="Main navigation"
      className={cn(
        "sticky top-0 z-40 border-b transition-colors",
        scrolled
          ? cn(
            "bg-background/90 border-border/60 backdrop-blur-md",
            "supports-[backdrop-filter]:bg-background/55",
          )
          : "border-transparent",
      )}
    >
      <div
        className={cn(
          "mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-4",
          "sm:h-16 md:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr]",
        )}
      >
        <div className="flex">
          <Logo />
        </div>
        <div className="hidden md:flex md:w-44 lg:w-64">
          <SearchButton onSearch={onSearch} />
        </div>
        <div className="flex items-center justify-end gap-2 sm:gap-1 xl:gap-3">
          <TryTerminalButton compact className="hidden sm:inline-flex" />
          <ThemeToggle />
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={githubLabel(stars)}
            className={cn(
              "hidden min-h-touch items-center gap-2 rounded-md px-2 font-mono text-xs uppercase",
              "tracking-wider text-muted-foreground transition-colors hover:text-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex",
            )}
          >
            <Github aria-hidden="true" className="size-4" />
            GitHub
            {stars ? (
              <>
                <span aria-hidden="true" className="h-4 w-px bg-border" />
                <StarCount stars={stars} />
              </>
            ) : null}
          </a>
          <MobileMenu onSearch={onSearch} stars={stars} />
        </div>
      </div>
    </nav>
  );
}
