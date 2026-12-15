"use client";

import { Compass, Github, Home, Menu, Wrench } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";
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
  { href: "/contribute", label: "Contribute", icon: Github },
];

function MobileMenu({ onSearch }: SearchTriggerProps) {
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
        "sticky top-0 z-40 border-b",
        scrolled ? "bg-background" : "border-transparent",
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
          <Button variant="ghost" className="hidden px-0 lg:inline-flex xl:px-4" asChild>
            <Link href="/tools" title="Tools">
              <Wrench aria-hidden="true" />
              <span className="sr-only xl:not-sr-only">Tools</span>
            </Link>
          </Button>
          <TryTerminalButton className="hidden sm:inline-flex" />
          <ThemeToggle />
          <Button variant="ghost" size="icon" className="hidden sm:inline-flex" asChild>
            <Link href="/contribute" aria-label="Contribute on GitHub">
              <Github aria-hidden="true" />
            </Link>
          </Button>
          <MobileMenu onSearch={onSearch} />
        </div>
      </div>
    </nav>
  );
}
