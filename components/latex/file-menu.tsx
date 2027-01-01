import { useRef, useState } from "react";
import {
  ChevronDown, Download, FileCode, FilePlus, FileText, FolderOpen, GraduationCap,
  Info, Trash2, UserRound,
} from "lucide-react";

import { BLANK, EXAMPLE, RESUME, SOURCE_LIMIT, type Draft } from "@/lib/latex/document";
import { clearDraft, updateDraft, useLatex } from "@/lib/stores/latex";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Compiled } from "./use-compiler";

function download(name: string, blob: Blob): void {
  const link = document.createElement("a");
  link.download = name;
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

type Props = {
  displayed: Compiled | undefined;
  showInfo: () => void;
  warn: (message: string) => void;
};

export function FileMenu({ displayed, showInfo, warn }: Props): React.JSX.Element {
  const { draft, status } = useLatex();
  const file = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Draft | "clear">();
  const stale = displayed && displayed.draft !== draft;

  function replace(next: Draft): void {
    if (status === "Local only") updateDraft(next, true);
    else setPending(next);
  }

  async function open(input: File): Promise<void> {
    if (!/\.tex$/i.test(input.name) || input.size > SOURCE_LIMIT) {
      return warn("Choose a UTF-8 .tex file up to 256 KB.");
    }
    try {
      const source = new TextDecoder("utf-8", { fatal: true }).decode(await input.arrayBuffer());
      if (source.includes("\0")) throw new Error();
      replace({ name: input.name, source, images: [] });
    } catch {
      warn("This file could not be read. Save it as UTF-8 text and try again.");
    }
  }

  return (
    <div className="flex items-center gap-1 sm:gap-2">
      <input ref={file} type="file" hidden accept=".tex" aria-label="Open local TeX file"
        onChange={(e) => {
          const input = e.currentTarget.files?.[0];
          e.currentTarget.value = "";
          if (input) void open(input);
        }} />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="h-11 rounded-xl border-border bg-card px-3">
            File <ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end"
          className="max-h-[var(--radix-dropdown-menu-content-available-height)] w-56
            overflow-y-auto rounded-xl p-1.5 [&_[role=menuitem]]:min-h-11
            [&_svg]:mr-2 [&_svg]:size-4">
          <DropdownMenuItem onSelect={() => file.current?.click()}>
            <FolderOpen /> Open .tex
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => {
            download(draft.name, new Blob([draft.source], { type: "text/plain;charset=utf-8" }));
          }}>
            <FileCode /> Download source
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>New document</DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => replace({
            name: "untitled.tex", source: BLANK, images: [],
          })}>
            <FilePlus /> Blank document
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => replace(EXAMPLE)}>
            <GraduationCap /> Physics notes
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => replace({
            name: "resume.tex", source: RESUME, images: [],
          })}>
            <UserRound /> Résumé
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={showInfo}>
            <Info /> Local compiler
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setPending("clear")}>
            <Trash2 /> Clear draft
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Button variant="outline" onClick={() => file.current?.click()}
        className="hidden h-11 rounded-xl border-border bg-card sm:inline-flex">
        <FolderOpen /> Open .tex
      </Button>
      <Button disabled={!displayed} className="h-11 rounded-xl px-3 sm:px-4"
        aria-label={stale ? "Download last successful PDF" : "Download PDF"}
        title={stale ? "Last successful PDF, not current edits" : "Download PDF"}
        onClick={() => {
          if (!displayed) return;
          const name = displayed.draft.name.replace(/\.tex$/i, ".pdf");
          download(name, new Blob([displayed.bytes], { type: "application/pdf" }));
        }}>
        <Download /><span className="hidden sm:inline">{stale ? "Last" : "Download"}</span> PDF
      </Button>
      <AlertDialog open={!!pending} onOpenChange={(open) => { if (!open) setPending(undefined); }}>
        <AlertDialogContent className="w-[calc(100%-2rem)] rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pending === "clear" ? "Clear this draft?" : "Replace this draft?"}
            </AlertDialogTitle>
            <AlertDialogDescription className="break-words">
              This removes {draft.name} and its images from this browser.
              {pending === "clear"
                ? " The example will reopen." : ` Open ${pending?.name} instead?`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction className="h-11" onClick={() => {
              if (pending === "clear") void clearDraft();
              else if (pending) updateDraft(pending, true);
            }}>
              {pending === "clear" ? <Trash2 /> : <FileText />}
              {pending === "clear" ? "Clear draft" : "Replace draft"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
