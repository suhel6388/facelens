"use client";

import * as React from "react";
import { ImagePlus, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { ALLOWED_IMAGE_MIME_TYPES, MAX_UPLOAD_SIZE_BYTES } from "@app/validation";
import { Button, Input, StatusBadge, cn } from "@app/ui";
import { ApiClientError, uploadsApi } from "@/lib/api-client";

export interface ImageUploadDropzoneProps {
  workspaceId: string;
  collectionId: string;
  disabled?: boolean;
  onUploaded: () => void | Promise<void>;
}

interface QueuedImageItem {
  id: string;
  file: File;
  previewUrl: string;
  dimensions: { width: number; height: number };
  status: "ready" | "uploading" | "uploaded" | "failed";
  error?: string;
}

async function computeSha256Hex(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function readImageDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("Unable to read image dimensions."));
    img.src = url;
  });
}

export function ImageUploadDropzone({
  workspaceId,
  collectionId,
  disabled = false,
  onUploaded,
}: ImageUploadDropzoneProps) {
  const [dragging, setDragging] = React.useState(false);
  const [items, setItems] = React.useState<QueuedImageItem[]>([]);
  const [authorizationBasis, setAuthorizationBasis] = React.useState("");
  const [consentConfirmed, setConsentConfirmed] = React.useState(false);
  const [subjectAdultConfirmed, setSubjectAdultConfirmed] = React.useState(false);
  const [progress, setProgress] = React.useState<number | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const itemsRef = React.useRef<QueuedImageItem[]>([]);
  itemsRef.current = items;

  React.useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const clearSelection = () => {
    for (const item of items) {
      URL.revokeObjectURL(item.previewUrl);
    }
    setItems([]);
    setProgress(null);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleSelectedFiles = async (fileList: FileList | File[] | null | undefined) => {
    if (!fileList || fileList.length === 0) return;
    const candidates = Array.from(fileList);
    const accepted: QueuedImageItem[] = [];

    for (const candidate of candidates) {
      if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(candidate.type)) {
        toast.error(`${candidate.name}: Only JPEG, PNG, and WebP images are allowed.`);
        continue;
      }
      if (candidate.size > MAX_UPLOAD_SIZE_BYTES) {
        toast.error(`${candidate.name}: Exceeds the 10 MB maximum file size.`);
        continue;
      }

      const objectUrl = URL.createObjectURL(candidate);
      try {
        const dims = await readImageDimensions(objectUrl);
        if (dims.width < 64 || dims.height < 64 || dims.width > 10000 || dims.height > 10000) {
          URL.revokeObjectURL(objectUrl);
          toast.error(`${candidate.name}: Dimensions must be 64x64 to 10000x10000 pixels.`);
          continue;
        }
        accepted.push({
          id: `${candidate.name}-${candidate.size}-${Math.random().toString(36).slice(2)}`,
          file: candidate,
          previewUrl: objectUrl,
          dimensions: dims,
          status: "ready",
        });
      } catch {
        URL.revokeObjectURL(objectUrl);
        toast.error(`${candidate.name}: Could not be decoded as a valid image.`);
      }
    }

    if (accepted.length > 0) {
      setItems((prev) => [...prev, ...accepted]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const pending = items.filter((i) => i.status === "ready" || i.status === "failed");
    if (pending.length === 0) {
      toast.error("Please select one or more valid images first.");
      return;
    }
    if (authorizationBasis.trim().length < 10) {
      toast.error("Documented authorization basis must be at least 10 characters.");
      return;
    }
    if (!consentConfirmed || !subjectAdultConfirmed) {
      toast.error("All consent and adult-subject confirmations are required.");
      return;
    }

    setSubmitting(true);
    setProgress(5);
    let successCount = 0;

    try {
      for (let idx = 0; idx < pending.length; idx++) {
        const current = pending[idx]!;
        setItems((prev) =>
          prev.map((i) => (i.id === current.id ? { ...i, status: "uploading", error: undefined } : i)),
        );

        try {
          const sha256 = await computeSha256Hex(current.file);
          const ticket = await uploadsApi.createTicket(workspaceId, {
            collectionId,
            mimeType: current.file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number],
            sizeBytes: current.file.size,
            width: current.dimensions.width,
            height: current.dimensions.height,
            sha256,
            authorizationBasis: authorizationBasis.trim(),
            consentConfirmed: true,
            subjectAdultConfirmed: true,
          });

          await uploadsApi.uploadDirect(ticket.uploadUrl, current.file, (pct) => {
            const overall = Math.round(((idx + pct / 100) / pending.length) * 100);
            setProgress(Math.max(5, Math.min(99, overall)));
          });

          successCount += 1;
          setItems((prev) =>
            prev.map((i) => (i.id === current.id ? { ...i, status: "uploaded" } : i)),
          );
        } catch (err) {
          const msg = err instanceof ApiClientError ? err.message : "Upload failed.";
          setItems((prev) =>
            prev.map((i) => (i.id === current.id ? { ...i, status: "failed", error: msg } : i)),
          );
        }
      }

      setProgress(100);
      if (successCount === pending.length) {
        toast.success(
          successCount === 1
            ? "Image enrolled in private storage (EXIF metadata stripped)"
            : `Bulk upload complete: ${successCount} images enrolled in private storage`,
        );
        clearSelection();
        setAuthorizationBasis("");
        setConsentConfirmed(false);
        setSubjectAdultConfirmed(false);
      } else if (successCount > 0) {
        toast.warning(
          `Uploaded ${successCount} of ${pending.length} images. Failed items remain queued.`,
        );
        setItems((prev) => prev.filter((i) => i.status !== "uploaded"));
      } else {
        toast.error("Failed to enroll selected images.");
      }

      if (successCount > 0) {
        await onUploaded();
      }
    } finally {
      setSubmitting(false);
      setProgress(null);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) void handleSelectedFiles(e.dataTransfer.files);
        }}
        className={cn(
          "relative flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-6 text-center transition-colors",
          dragging ? "border-primary bg-primary/5" : "border-border bg-surface/60",
          disabled && "pointer-events-none opacity-50",
        )}
      >
        <label
          htmlFor="collection-upload-input"
          className="flex cursor-pointer flex-col items-center gap-2"
        >
          <ImagePlus className="h-8 w-8 text-muted" aria-hidden="true" />
          <span className="text-sm font-medium text-white">
            Drag &amp; drop one or multiple images, or click to browse
          </span>
          <span className="text-xs text-muted">
            Bulk upload supported &middot; JPEG, PNG, WebP &middot; 64&times;64 to
            10000&times;10000px &middot; max 10 MB each &middot; EXIF stripped
          </span>
          <input
            id="collection-upload-input"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={disabled || submitting}
            onChange={(e) => {
              void handleSelectedFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </label>

        {items.length > 0 ? (
          <div className="mt-2 w-full">
            <div className="mb-2 flex items-center justify-between text-xs text-muted">
              <span>{items.length} image(s) selected</span>
              {!submitting ? (
                <button
                  type="button"
                  onClick={clearSelection}
                  className="text-xs text-danger hover:underline"
                >
                  Clear all
                </button>
              ) : null}
            </div>
            <div className="grid max-h-60 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="relative flex flex-col gap-1 rounded-lg border border-border bg-card p-2 text-left"
                >
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="h-24 w-full rounded object-cover"
                  />
                  {!submitting ? (
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.file.name}`}
                      className="absolute right-1 top-1 rounded-full border border-border bg-card/90 p-1 text-muted hover:text-white"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  ) : null}
                  <p className="truncate text-[11px] font-medium text-white">{item.file.name}</p>
                  <div className="flex items-center justify-between text-[10px] text-muted">
                    <span>
                      {item.dimensions.width}&times;{item.dimensions.height}
                    </span>
                    <StatusBadge
                      status={
                        item.status === "uploaded"
                          ? "completed"
                          : item.status === "failed"
                            ? "failed"
                            : "queued"
                      }
                      label={item.status}
                    />
                  </div>
                  {item.error ? <p className="text-[10px] text-danger">{item.error}</p> : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="auth-basis" className="text-sm font-medium text-white">
          Documented Authorization Basis
        </label>
        <Input
          id="auth-basis"
          required
          minLength={10}
          disabled={disabled || submitting}
          placeholder="e.g. Signed employee badge consent form #2026-04"
          value={authorizationBasis}
          onChange={(e) => setAuthorizationBasis(e.target.value)}
        />
      </div>

      <label className="flex items-start gap-2.5 text-xs text-muted">
        <input
          type="checkbox"
          checked={consentConfirmed}
          disabled={disabled || submitting}
          onChange={(e) => setConsentConfirmed(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
        />
        <span>
          I confirm documented permission/consent has been obtained for these subjects and
          processing purpose.
        </span>
      </label>

      <label className="flex items-start gap-2.5 text-xs text-muted">
        <input
          type="checkbox"
          checked={subjectAdultConfirmed}
          disabled={disabled || submitting}
          onChange={(e) => setSubjectAdultConfirmed(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
        />
        <span>I confirm that no minors are depicted in these images.</span>
      </label>

      {progress !== null ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-xs text-muted">
            <span>Uploading to private storage...</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
            <div
              className="h-full rounded-full bg-gradient-to-r from-secondary to-primary transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      ) : null}

      <div className="flex items-center justify-between pt-1">
        <span className="inline-flex items-center gap-1.5 text-xs text-muted">
          <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
          Signed private upload
        </span>
        <Button type="submit" loading={submitting} disabled={disabled || items.length === 0}>
          {items.length > 1 ? `Enroll ${items.length} images` : "Enroll image"}
        </Button>
      </div>
    </form>
  );
}
