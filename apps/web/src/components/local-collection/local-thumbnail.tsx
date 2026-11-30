"use client";

import * as React from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@app/ui";
import { localCollectionStore } from "@/lib/local-collection/indexeddb-store";

export interface LocalThumbnailProps {
  imageId: string;
  alt: string;
  className?: string;
  fullResolution?: boolean;
}

export function LocalThumbnail({
  imageId,
  alt,
  className,
  fullResolution = false,
}: LocalThumbnailProps) {
  const [src, setSrc] = React.useState<string | null>(null);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    setFailed(false);
    setSrc(null);

    const load = async () => {
      try {
        const blob = fullResolution
          ? await localCollectionStore.getOriginalBlob(imageId)
          : await localCollectionStore.getThumbnailBlob(imageId);
        if (!active) return;
        if (!blob) {
          setFailed(true);
          return;
        }
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      } catch {
        if (active) setFailed(true);
      }
    };

    void load();

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [imageId, fullResolution]);

  if (failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-surface text-muted",
          className,
        )}
      >
        <ImageOff className="h-5 w-5" aria-hidden="true" />
      </div>
    );
  }

  if (!src) {
    return <div className={cn("animate-pulse bg-surface", className)} aria-hidden="true" />;
  }

  return <img src={src} alt={alt} className={cn("object-cover", className)} />;
}
