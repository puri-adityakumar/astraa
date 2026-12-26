"use client";

import { useEffect, useEffectEvent, useState, type ReactElement } from "react";
import { Upload } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useJsonEditor } from "@/lib/stores/json-editor";
import { validateFile, readFileAsText, MAX_DOCUMENT_BYTES } from "@/lib/json/validators";
import { logError } from "@/lib/error-handler";
import { cn } from "@/lib/utils";

export function DropzoneOverlay(): ReactElement | null {
  const importingCsv = useJsonEditor((s) => s.view === "convert" && s.convertFormat === "csv");
  const setText = useJsonEditor((s) => s.setText);
  const { toast } = useToast();
  if (importingCsv) return null;

  const openJson = async (files: FileList) => {
    const file = files[0];
    if (!file) return;
    const check = validateFile(file);
    if (!check.ok) {
      toast({
        title: "File rejected",
        description:
          check.reason === "size"
            ? `Max ${Math.round(MAX_DOCUMENT_BYTES / 1024 / 1024)} MB.`
            : "Open a .json file here. For CSV, use Convert → CSV.",
        variant: "destructive",
      });
      return;
    }
    try {
      const content = await readFileAsText(file);
      setText(content, "file");
      toast({ title: "Loaded", description: file.name });
    } catch (err) {
      logError(err, { context: "json-editor/dropzone" });
      toast({ title: "Drop failed", variant: "destructive" });
    }
  };

  return <FileDropzone title="Drop to open" hint=".json file · up to 50 MB" onFiles={openJson} />;
}

export function FileDropzone({ title, hint, onFiles }: {
  title: string;
  hint: string;
  onFiles: (files: FileList) => void;
}): ReactElement | null {
  const [over, setOver] = useState(false);
  const receive = useEffectEvent(onFiles);

  useEffect(() => {
    let depth = 0;
    const isFile = (e: DragEvent) =>
      !!e.dataTransfer && Array.from(e.dataTransfer.types).includes("Files");

    const onEnter = (e: DragEvent) => {
      if (!isFile(e)) return;
      depth++;
      setOver(true);
    };
    const onLeave = (e: DragEvent) => {
      if (!isFile(e)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setOver(false);
    };
    const onOver = (e: DragEvent) => {
      if (isFile(e)) e.preventDefault();
    };
    const onDrop = (e: DragEvent) => {
      if (!isFile(e)) return;
      e.preventDefault();
      depth = 0;
      setOver(false);
      if (e.dataTransfer) receive(e.dataTransfer.files);
    };

    window.addEventListener("dragenter", onEnter);
    window.addEventListener("dragleave", onLeave);
    window.addEventListener("dragover", onOver);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onEnter);
      window.removeEventListener("dragleave", onLeave);
      window.removeEventListener("dragover", onOver);
      window.removeEventListener("drop", onDrop);
    };
  }, []);

  if (!over) return null;
  return (
    <div
      aria-hidden
      className={cn(
        "fixed inset-0 z-50 bg-primary/20 backdrop-blur-sm",
        "flex items-center justify-center pointer-events-none",
      )}
    >
      <div
        className={cn(
          "rounded-xl border-2 border-dashed border-primary",
          "bg-background/95 px-8 py-6 text-center",
        )}
      >
        <Upload className="h-8 w-8 mx-auto mb-2 text-primary" />
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}
