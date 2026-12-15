"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="min-h-touch min-w-touch"
      aria-label="Toggle theme"
    >
      <Moon className="hidden dark:block" aria-hidden="true" />
      <Sun className="dark:hidden" aria-hidden="true" />
    </Button>
  );
}
