"use client";

import { useState } from "react";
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

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button type="button" variant="outline" className="min-h-touch w-full gap-2 sm:hidden">
          <BookOpen className="size-4" aria-hidden="true" />
          Reference &amp; tests
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="max-h-[85vh] overflow-y-auto"
      >
        <SheetHeader className="text-left">
          <SheetTitle>Regex reference</SheetTitle>
          <SheetDescription className="sr-only">
            Find starters, cheatsheet tokens, explanations, tests and code samples.
          </SheetDescription>
        </SheetHeader>
        <div className="mt-4">
          <ReferencePanel
            onInsertAtCaret={(text) => {
              onInsertAtCaret(text);
              setOpen(false);
            }}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
