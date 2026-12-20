"use client";

import type { ChangeEvent } from "react";
import { useToast } from "@/components/ui/use-toast";
import { useSnippetGenerator } from "@/lib/stores/snippet-generator";
import { validateCodeLength } from "@/lib/snippet-generator/validators";
import { cn } from "@/lib/utils";
import styles from "./code-editor.module.css";

export type CodeEditing = { id: string; descriptionId: string; wrap: boolean };

export function CodeEditor({ id, descriptionId, wrap, expanded }: CodeEditing & { expanded?: boolean }) {
  const code = useSnippetGenerator((s) => s.code);
  const setCode = useSnippetGenerator((s) => s.setCode);
  const { toast } = useToast();

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    const next = event.currentTarget.value;
    if (!validateCodeLength(next).ok) {
      toast({
        title: "Code too large",
        description: "Maximum 100 KB.",
        variant: "destructive",
      });
      return;
    }
    setCode(next);
  }

  return (
    <textarea
      id={id}
      data-snippet-editor=""
      value={code}
      dir="ltr"
      wrap={wrap ? "soft" : "off"}
      onChange={handleChange}
      spellCheck={false}
      autoCapitalize="off"
      autoCorrect="off"
      aria-label="Snippet code"
      aria-describedby={descriptionId}
      className={expanded
        ? "h-[min(44dvh,20rem)] w-full resize-none rounded-md border bg-background p-3 font-mono !text-base"
        : cn(styles.text, styles.input, wrap && styles.wrap)}
    />
  );
}
