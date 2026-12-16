"use client"

import Image from "next/image";
import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface ImagePreviewProps {
  image: string | null;
  loading: boolean;
  panel: boolean;
}

export function ImagePreview({ image, loading, panel }: ImagePreviewProps) {
  return (
    <div className={cn(
      "relative overflow-hidden rounded-md",
      panel
        ? "h-14 bg-term-surface sm:h-44"
        : "aspect-[16/10] max-h-96 bg-muted",
    )}>
      {image ? (
        <Image
          src={image}
          alt="Preview"
          fill
          unoptimized
          className="object-contain"
        />
      ) : (
        <div className={cn(
          "absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center",
          panel ? "text-xs text-term-muted" : "text-sm text-muted-foreground",
        )}>
          <ImageIcon aria-hidden="true" className={panel ? "size-5" : "size-8 text-primary"} />
          <p className={panel ? "sr-only sm:not-sr-only" : undefined}>
            {loading ? "Reading image…" : "Upload an image to preview"}
          </p>
        </div>
      )}
    </div>
  );
}
