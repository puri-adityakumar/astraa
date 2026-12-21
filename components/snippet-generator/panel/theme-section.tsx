"use client";

import { useId } from "react";
import { Label } from "@/components/ui/label";
import { THEMES } from "@/lib/snippet-generator/defaults";
import { useSnippetGenerator } from "@/lib/stores/snippet-generator";

export function ThemeSection() {
  const id = useId();
  const theme = useSnippetGenerator((s) => s.theme);
  const setTheme = useSnippetGenerator((s) => s.setTheme);

  return (
    <div className="space-y-1">
      <Label htmlFor={id}>Syntax palette</Label>
      <select id={id} value={theme} onChange={(event) => setTheme(event.target.value)}
        className="min-h-touch w-full rounded-md border bg-background px-2 text-sm">
        {THEMES.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
    </div>
  );
}
