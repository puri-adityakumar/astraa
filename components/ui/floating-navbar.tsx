"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useReducedMotion } from "@/lib/animations/hooks";
import { cn } from "@/lib/utils";
import { SearchButton, type SearchTriggerProps } from "@/components/command-menu";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { TryTerminalButton } from "@/components/try-terminal";
import { Button } from "@/components/ui/button";

export function FloatingNav({ onSearch }: SearchTriggerProps) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let lastY = window.scrollY;
    const handleScroll = () => {
      const currentY = window.scrollY;
      setVisible(currentY < 50 || currentY <= lastY);
      lastY = currentY;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav
      aria-label="Main navigation"
      onKeyDown={(event) => {
        if (event.key === "Enter") event.stopPropagation();
      }}
      className={cn(
        "fixed inset-x-0 top-6 z-40 mx-auto flex w-[calc(100%-1rem)] max-w-2xl",
        "items-center justify-between rounded-full border bg-card/90 px-2 py-2 shadow-sm",
        "backdrop-blur-lg dark:shadow-none",
        !reducedMotion && "transition-transform",
        "max-[319px]:[&>a:first-child]:justify-center",
        "min-[374px]:w-[calc(100%-2rem)] min-[374px]:gap-1 min-[374px]:px-4",
        "min-[380px]:px-6 xs:gap-2",
        !visible && "-translate-y-[150%] focus-within:translate-y-0",
      )}
    >
      <Logo compact className="max-[319px]:hidden" />
      <SearchButton onSearch={onSearch} floating />
      <div className="flex shrink-0 items-center xs:gap-2">
        <ThemeToggle />
        <TryTerminalButton compact />
        <Button variant="ghost" size="icon" onClick={() => router.back()} aria-label="Go back">
          <ArrowLeft aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
