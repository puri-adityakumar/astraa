"use client";

import { useRef, useState } from "react";
import { BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ReferencePanel } from "./reference-panel";

export interface ReferenceSheetProps {
  onInsertAtCaret: (text: string) => void;
}

export function ReferenceSheet({ onInsertAtCaret }: ReferenceSheetProps) {
  const [open, setOpen] = useState(false);
  const returnToPattern = useRef(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          aria-label="Reference & tests"
          className="min-h-touch gap-2 px-2 !text-sm"
        >
          <BookOpen className="size-4" aria-hidden="true" />
          <span className="hidden min-[390px]:inline">Reference</span>
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[85dvh] max-w-3xl overflow-y-auto rounded-t-xl p-3 sm:p-6
          [&>button]:right-2 [&>button]:top-1 [&>button]:grid [&>button]:place-items-center"
        onCloseAutoFocus={(event) => {
          if (!returnToPattern.current) return;
          event.preventDefault();
          returnToPattern.current = false;
          document.getElementById("regex-pattern")?.focus();
        }}
      >
        <SheetHeader className="text-left">
          <SheetTitle>Regex reference</SheetTitle>
          <SheetDescription className="sr-only">
            Find starters, cheatsheet tokens, explanations, tests and code samples.
          </SheetDescription>
        </SheetHeader>
        <div className="mt-4">
          <ReferencePanel
            onLoadStarter={() => {
              returnToPattern.current = true;
              setOpen(false);
            }}
            onInsertAtCaret={(text) => {
              returnToPattern.current = true;
              onInsertAtCaret(text);
              setOpen(false);
            }}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
