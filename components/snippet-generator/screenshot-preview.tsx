"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import {
  validateImageFile,
  readFileAsDataUrl,
  MAX_IMAGE_BYTES,
} from "@/lib/snippet-generator/validators";
import { logError } from "@/lib/error-handler";

type Props = {
  dataUrl: string | null;
  padding: number;
};

export function ScreenshotPreview({ dataUrl, padding }: Props) {
  return (
    <div style={{ padding }}>
      {dataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={dataUrl} alt="Uploaded screenshot" className="h-auto max-w-full" />
      ) : (
        <p className="text-sm text-zinc-400">No screenshot uploaded</p>
      )}
    </div>
  );
}

export function ScreenshotSource({
  dataUrl,
  onChange,
}: {
  dataUrl: string | null;
  onChange: (dataUrl: string | null) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const chooseButton = useRef<HTMLButtonElement>(null);
  const { toast } = useToast();

  const onSelectFile = async (file: File) => {
    const check = validateImageFile(file);
    if (!check.ok) {
      const description =
        check.reason === "size"
          ? `Image must be under ${Math.round(MAX_IMAGE_BYTES / 1024 / 1024)} MB.`
          : "Only PNG, JPEG, and WebP supported.";
      toast({ title: "Image rejected", description, variant: "destructive" });
      return;
    }
    try {
      const url = await readFileAsDataUrl(file);
      onChange(url);
    } catch (e) {
      logError(e, { context: "snippet-generator/screenshot-upload" });
      toast({
        title: "Upload failed",
        description: "Please try a different file.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      <Button
        type="button"
        variant="outline"
        ref={chooseButton}
        className="min-h-touch max-[799px]:px-2"
        aria-label={dataUrl ? "Replace screenshot" : "Choose screenshot"}
        onClick={() => fileInput.current?.click()}
      >
        <span className="hidden min-[800px]:inline">{dataUrl ? "Replace screenshot" : "Choose screenshot"}</span>
        <span className="min-[800px]:hidden">{dataUrl ? "Replace" : "Upload"}</span>
      </Button>
      {dataUrl && (
        <Button
          type="button"
          variant="ghost"
          className="min-h-touch max-[799px]:px-2"
          onClick={() => {
            onChange(null);
            chooseButton.current?.focus();
          }}
        >
          Remove
        </Button>
      )}
      <p className="sr-only text-xs text-muted-foreground lg:not-sr-only">PNG / JPG / WebP, max 5 MB</p>
      <input
        ref={fileInput}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void onSelectFile(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}
