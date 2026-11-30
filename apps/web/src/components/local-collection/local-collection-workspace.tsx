"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Eye,
  FileWarning,
  HardDrive,
  ImagePlus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Input,
  StatusBadge,
  cn,
} from "@app/ui";
import {
  LocalImageSearchIndex,
  SUPPORTED_LOCAL_IMAGE_TYPES,
  extractImageFeatures,
  type ExtractedImageData,
  type ImageMatchResult,
  type SearchExecutionResult,
  type SearchableImageRecord,
} from "@/lib/local-collection/image-features";
import {
  LocalStorageError,
  formatBytes,
  localCollectionStore,
  type StorageUsageStats,
} from "@/lib/local-collection/indexeddb-store";
import { LocalThumbnail } from "./local-thumbnail";

interface BatchIssue {
  fileName: string;
  reason: string;
  kind: "duplicate" | "error";
}

interface UploadProgressState {
  active: boolean;
  processed: number;
  total: number;
  saved: number;
  duplicates: number;
  failed: number;
  issues: BatchIssue[];
}

interface SuspectQueryState {
  fileName: string;
  sizeBytes: number;
  previewUrl: string;
  extracted: ExtractedImageData;
}

function generateRecordId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `loc-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function matchTypeBadgeLabel(matchType: ImageMatchResult["matchType"]): {
  label: string;
  status: "completed" | "queued" | "processing";
} {
  switch (matchType) {
    case "exact":
      return { label: "Exact Match", status: "completed" };
    case "near-exact":
      return { label: "Near-Exact", status: "completed" };
    case "high":
      return { label: "High Match", status: "processing" };
    default:
      return { label: "Visual Match", status: "queued" };
  }
}

export function LocalCollectionWorkspace() {
  const indexRef = React.useRef(new LocalImageSearchIndex());
  const bulkInputRef = React.useRef<HTMLInputElement>(null);
  const suspectInputRef = React.useRef<HTMLInputElement>(null);

  const [records, setRecords] = React.useState<SearchableImageRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [storageError, setStorageError] = React.useState<string | null>(null);
  const [usage, setUsage] = React.useState<StorageUsageStats>({
    itemCount: 0,
    collectionBytes: 0,
    browserUsedBytes: null,
    browserQuotaBytes: null,
  });

  // Collection filter & preview
  const [filterText, setFilterText] = React.useState("");
  const [previewRecord, setPreviewRecord] = React.useState<SearchableImageRecord | null>(null);
  const [clearAllOpen, setClearAllOpen] = React.useState(false);

  // Bulk upload state
  const [bulkDragging, setBulkDragging] = React.useState(false);
  const [uploadState, setUploadState] = React.useState<UploadProgressState>({
    active: false,
    processed: 0,
    total: 0,
    saved: 0,
    duplicates: 0,
    failed: 0,
    issues: [],
  });

  // Suspect / reference search state
  const [suspectDragging, setSuspectDragging] = React.useState(false);
  const [suspect, setSuspect] = React.useState<SuspectQueryState | null>(null);
  const [suspectProcessing, setSuspectProcessing] = React.useState(false);
  const [minSimilarity, setMinSimilarity] = React.useState(60);
  const [searchResult, setSearchResult] = React.useState<SearchExecutionResult | null>(null);
  const [compareMatch, setCompareMatch] = React.useState<ImageMatchResult | null>(null);

  const refreshUsage = React.useCallback(async (currentRecords: SearchableImageRecord[]) => {
    const stats = await localCollectionStore.getStorageUsage(currentRecords);
    setUsage(stats);
  }, []);

  const loadCollection = React.useCallback(async () => {
    setLoading(true);
    setStorageError(null);
    try {
      const loaded = await localCollectionStore.listRecords();
      indexRef.current.rebuild(loaded);
      setRecords(loaded);
      await refreshUsage(loaded);
    } catch (err) {
      const message =
        err instanceof LocalStorageError
          ? err.message
          : "Unable to access browser IndexedDB storage.";
      setStorageError(message);
    } finally {
      setLoading(false);
    }
  }, [refreshUsage]);

  React.useEffect(() => {
    void loadCollection();
  }, [loadCollection]);

  React.useEffect(() => {
    return () => {
      if (suspect?.previewUrl) {
        URL.revokeObjectURL(suspect.previewUrl);
      }
    };
  }, [suspect]);

  const runSearchWithQuery = React.useCallback(
    (query: SuspectQueryState | null, threshold: number) => {
      if (!query) {
        setSearchResult(null);
        return;
      }
      const res = indexRef.current.search(
        query.extracted.sha256,
        query.extracted.signature,
        {
          minSimilarity: threshold,
          maxResults: 30,
        },
      );
      setSearchResult(res);
    },
    [],
  );

  // Re-run search automatically when collection or threshold changes while a suspect image is loaded
  React.useEffect(() => {
    if (suspect) {
      runSearchWithQuery(suspect, minSimilarity);
    }
  }, [records, suspect, minSimilarity, runSearchWithQuery]);

  const handleBulkFiles = async (fileList: FileList | File[] | null | undefined) => {
    if (!fileList || fileList.length === 0) return;
    if (uploadState.active) {
      toast.error("A bulk upload is already in progress.");
      return;
    }

    const files = Array.from(fileList);
    setStorageError(null);
    setUploadState({
      active: true,
      processed: 0,
      total: files.length,
      saved: 0,
      duplicates: 0,
      failed: 0,
      issues: [],
    });

    let savedCount = 0;
    let duplicateCount = 0;
    let failedCount = 0;
    const issues: BatchIssue[] = [];
    const newRecords: SearchableImageRecord[] = [];
    let quotaHit = false;

    for (let i = 0; i < files.length; i++) {
      const file = files[i]!;
      try {
        const extracted = await extractImageFeatures(file);

        if (indexRef.current.hasSha256(extracted.sha256)) {
          duplicateCount++;
          issues.push({
            fileName: file.name,
            reason: "Duplicate image already in collection",
            kind: "duplicate",
          });
        } else {
          const record: SearchableImageRecord = {
            id: generateRecordId(),
            name: file.name,
            mimeType: extracted.mimeType,
            sizeBytes: file.size,
            width: extracted.width,
            height: extracted.height,
            sha256: extracted.sha256,
            createdAt: Date.now(),
            signature: extracted.signature,
          };

          await localCollectionStore.addImage(record, file, extracted.thumbnailBlob);
          indexRef.current.add(record);
          newRecords.push(record);
          savedCount++;
        }
      } catch (err) {
        if (err instanceof LocalStorageError && err.code === "DUPLICATE_IMAGE") {
          duplicateCount++;
          issues.push({
            fileName: file.name,
            reason: "Duplicate image already in collection",
            kind: "duplicate",
          });
        } else if (err instanceof LocalStorageError && err.code === "QUOTA_EXCEEDED") {
          failedCount++;
          quotaHit = true;
          issues.push({
            fileName: file.name,
            reason: err.message,
            kind: "error",
          });
          setStorageError(err.message);
          toast.error(err.message);
          break;
        } else if (
          err instanceof LocalStorageError &&
          (err.code === "PERMISSION_DENIED" || err.code === "INDEXEDDB_UNAVAILABLE")
        ) {
          failedCount++;
          issues.push({ fileName: file.name, reason: err.message, kind: "error" });
          setStorageError(err.message);
          toast.error(err.message);
          break;
        } else {
          failedCount++;
          issues.push({
            fileName: file.name,
            reason: err instanceof Error ? err.message : "Failed to process image.",
            kind: "error",
          });
        }
      }

      setUploadState({
        active: !quotaHit && i < files.length - 1,
        processed: i + 1,
        total: files.length,
        saved: savedCount,
        duplicates: duplicateCount,
        failed: failedCount,
        issues: [...issues],
      });

      await yieldToMainThread();
    }

    if (newRecords.length > 0) {
      const updated = [...newRecords.reverse(), ...records];
      setRecords(updated);
      await refreshUsage(updated);
    }

    setUploadState((prev) => ({ ...prev, active: false }));

    if (savedCount > 0 && !quotaHit) {
      toast.success(
        `Saved ${savedCount} image${savedCount === 1 ? "" : "s"} to browser IndexedDB` +
          (duplicateCount > 0 ? ` (${duplicateCount} duplicate${duplicateCount === 1 ? "" : "s"} skipped)` : ""),
      );
    } else if (duplicateCount > 0 && failedCount === 0 && savedCount === 0) {
      toast.info(
        `Skipped ${duplicateCount} duplicate image${duplicateCount === 1 ? "" : "s"} already in collection.`,
      );
    } else if (failedCount > 0 && savedCount === 0 && !quotaHit) {
      toast.error(`Unable to import ${failedCount} file${failedCount === 1 ? "" : "s"}.`);
    }
  };

  const handleDeleteImage = async (id: string) => {
    try {
      await localCollectionStore.deleteImage(id);
      const updated = records.filter((r) => r.id !== id);
      indexRef.current.rebuild(updated);
      setRecords(updated);
      await refreshUsage(updated);
      if (previewRecord?.id === id) setPreviewRecord(null);
      if (compareMatch?.record.id === id) setCompareMatch(null);
      toast.success("Image removed from local collection");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete image");
    }
  };

  const handleClearAll = async () => {
    try {
      await localCollectionStore.clearAll();
      indexRef.current.rebuild([]);
      setRecords([]);
      setPreviewRecord(null);
      setCompareMatch(null);
      setSearchResult(null);
      await refreshUsage([]);
      setClearAllOpen(false);
      toast.success("Local collection cleared");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to clear collection");
    }
  };

  const handleSuspectFile = async (file: File | undefined) => {
    if (!file) return;
    setSuspectProcessing(true);
    try {
      const extracted = await extractImageFeatures(file);
      const previewUrl = URL.createObjectURL(file);
      setSuspect((prev) => {
        if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
        return {
          fileName: file.name,
          sizeBytes: file.size,
          previewUrl,
          extracted,
        };
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to read suspect image.");
    } finally {
      setSuspectProcessing(false);
    }
  };

  const clearSuspect = () => {
    if (suspect?.previewUrl) URL.revokeObjectURL(suspect.previewUrl);
    setSuspect(null);
    setSearchResult(null);
    setCompareMatch(null);
  };

  const filteredRecords = React.useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.mimeType.toLowerCase().includes(q) ||
        r.sha256.toLowerCase().includes(q),
    );
  }, [records, filterText]);

  const progressPercent =
    uploadState.total > 0 ? Math.round((uploadState.processed / uploadState.total) * 100) : 0;

  const quotaPercent =
    usage.browserQuotaBytes && usage.browserUsedBytes !== null && usage.browserQuotaBytes > 0
      ? Math.min(100, Math.round((usage.browserUsedBytes / usage.browserQuotaBytes) * 100))
      : null;

  return (
    <div className="flex flex-col gap-6">
      {/* Client-side privacy banner */}
      <Card className="border-secondary/30 bg-secondary/5">
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" />
            <div className="text-sm text-muted">
              <p className="font-medium text-white">
                100% Client-Side Browser Storage &amp; Visual Matching
              </p>
              <p className="mt-0.5">
                All uploaded images, perceptual hashes (dHash/aHash), and visual embeddings are
                stored exclusively in your browser&apos;s IndexedDB. Nothing is sent to any server
                or database.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <StatusBadge status="completed" label="IndexedDB Only" />
          </div>
        </CardContent>
      </Card>

      {storageError ? (
        <Card className="border-danger/40 bg-danger/10">
          <CardContent className="flex items-start gap-3 text-sm text-white">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
            <div>
              <p className="font-medium">Storage Notice</p>
              <p className="mt-0.5 text-muted">{storageError}</p>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Storage Usage & Quick Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-elevated text-primary">
              <Database className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs text-muted">Saved Collection</p>
              <p className="text-lg font-semibold text-white">
                {usage.itemCount} {usage.itemCount === 1 ? "image" : "images"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-elevated text-secondary">
              <HardDrive className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted">Collection Size &amp; Quota</p>
              <p className="truncate text-lg font-semibold text-white">
                {formatBytes(usage.collectionBytes)}
                {usage.browserQuotaBytes
                  ? ` / ${formatBytes(usage.browserQuotaBytes)}`
                  : ""}
              </p>
              {quotaPercent !== null ? (
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface">
                  <div
                    className="h-full bg-secondary transition-all"
                    style={{ width: `${quotaPercent}%` }}
                  />
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted">Collection Controls</p>
              <p className="mt-0.5 text-sm font-medium text-white">
                {records.length > 0 ? "Manage local vault" : "Vault is empty"}
              </p>
            </div>
            <Button
              variant="destructive"
              size="sm"
              disabled={records.length === 0 || uploadState.active}
              onClick={() => setClearAllOpen(true)}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Clear All
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Main Two-Column Workspace */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left Column: Bulk Upload + Saved Collection */}
        <div className="flex flex-col gap-6 xl:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Bulk Image Upload</CardTitle>
              <CardDescription>
                Drag &amp; drop multiple images or select a batch. Duplicates are automatically
                detected via SHA-256 and skipped.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setBulkDragging(true);
                }}
                onDragLeave={() => setBulkDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setBulkDragging(false);
                  void handleBulkFiles(e.dataTransfer.files);
                }}
                className={cn(
                  "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors",
                  bulkDragging
                    ? "border-primary bg-primary/10"
                    : "border-border bg-surface hover:border-white/30",
                )}
              >
                <Upload className="h-8 w-8 text-primary" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-white">
                  Drop multiple images here to add to your local collection
                </p>
                <p className="mt-1 text-xs text-muted">
                  JPEG, PNG, WebP, GIF, BMP, or AVIF &middot; Up to 25 MB each
                </p>
                <input
                  ref={bulkInputRef}
                  type="file"
                  multiple
                  aria-label="Select multiple images to upload"
                  accept={SUPPORTED_LOCAL_IMAGE_TYPES.join(",")}
                  className="sr-only"
                  onChange={(e) => {
                    void handleBulkFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="mt-4"
                  disabled={uploadState.active}
                  onClick={() => bulkInputRef.current?.click()}
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  Select Multiple Images
                </Button>
              </div>

              {uploadState.total > 0 ? (
                <div className="rounded-xl border border-border bg-surface p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-white">
                      {uploadState.active
                        ? `Processing ${uploadState.processed} of ${uploadState.total} images...`
                        : `Batch complete (${uploadState.processed}/${uploadState.total})`}
                    </span>
                    <span className="font-mono text-muted">{progressPercent}%</span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={progressPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Bulk upload progress"
                    className="mt-2 h-2 w-full overflow-hidden rounded-full bg-background"
                  >
                    <div
                      className="h-full bg-primary transition-all duration-150"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-3 text-xs">
                    <span className="inline-flex items-center gap-1 text-success">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {uploadState.saved} saved
                    </span>
                    {uploadState.duplicates > 0 ? (
                      <span className="text-muted">
                        {uploadState.duplicates} duplicate
                        {uploadState.duplicates === 1 ? "" : "s"} skipped
                      </span>
                    ) : null}
                    {uploadState.failed > 0 ? (
                      <span className="inline-flex items-center gap-1 text-danger">
                        <FileWarning className="h-3.5 w-3.5" aria-hidden="true" />
                        {uploadState.failed} failed
                      </span>
                    ) : null}
                  </div>

                  {uploadState.issues.length > 0 ? (
                    <ul className="mt-3 max-h-28 space-y-1 overflow-y-auto border-t border-border pt-2.5 text-xs">
                      {uploadState.issues.map((issue, idx) => (
                        <li
                          key={`${issue.fileName}-${idx}`}
                          className={cn(
                            "flex items-center justify-between gap-2",
                            issue.kind === "error" ? "text-danger" : "text-muted",
                          )}
                        >
                          <span className="truncate font-medium">{issue.fileName}</span>
                          <span className="shrink-0">{issue.reason}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Saved Collection Gallery */}
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Saved Collection ({records.length})</CardTitle>
                <CardDescription>
                  Indexed locally with 64-bit dHash/aHash &amp; 64-dim visual embeddings
                </CardDescription>
              </div>
              {records.length > 0 ? (
                <div className="w-full sm:w-56">
                  <Input
                    type="search"
                    aria-label="Filter saved images"
                    placeholder="Filter by filename..."
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                  />
                </div>
              ) : null}
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-sm text-muted">Loading local collection from IndexedDB...</p>
              ) : records.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-surface px-4 py-10 text-center">
                  <p className="text-sm font-medium text-white">No images in your local collection</p>
                  <p className="mt-1 text-xs text-muted">
                    Upload one or more images above to build your client-side search index.
                  </p>
                </div>
              ) : filteredRecords.length === 0 ? (
                <p className="text-sm text-muted">No saved images match &ldquo;{filterText}&rdquo;.</p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {filteredRecords.map((rec) => (
                    <div
                      key={rec.id}
                      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface"
                    >
                      <button
                        type="button"
                        onClick={() => setPreviewRecord(rec)}
                        className="relative aspect-square w-full overflow-hidden bg-background text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                        aria-label={`Preview ${rec.name}`}
                      >
                        <LocalThumbnail
                          imageId={rec.id}
                          alt={rec.name}
                          className="h-full w-full transition-transform duration-200 group-hover:scale-105"
                        />
                        <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100">
                          <Eye className="h-3 w-3" aria-hidden="true" />
                          Preview
                        </span>
                      </button>
                      <div className="flex items-center justify-between gap-2 p-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-white" title={rec.name}>
                            {rec.name}
                          </p>
                          <p className="text-[11px] text-muted">
                            {rec.width}&times;{rec.height} &middot; {formatBytes(rec.sizeBytes)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteImage(rec.id)}
                          aria-label={`Delete ${rec.name}`}
                          className="rounded-md p-1.5 text-muted hover:bg-elevated hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Suspect / Reference Image Search */}
        <div className="flex flex-col gap-6 xl:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Search by Suspect / Reference Image</CardTitle>
              <CardDescription>
                Upload a query image to find visually similar matches in your saved collection.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setSuspectDragging(true);
                }}
                onDragLeave={() => setSuspectDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setSuspectDragging(false);
                  void handleSuspectFile(e.dataTransfer.files[0]);
                }}
                className={cn(
                  "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-6 text-center transition-colors",
                  suspectDragging
                    ? "border-secondary bg-secondary/10"
                    : "border-border bg-surface hover:border-white/30",
                )}
              >
                {suspect ? (
                  <div className="flex w-full items-center gap-3 text-left">
                    <img
                      src={suspect.previewUrl}
                      alt={suspect.fileName}
                      className="h-20 w-20 shrink-0 rounded-lg border border-border object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">{suspect.fileName}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {suspect.extracted.width}&times;{suspect.extracted.height} &middot;{" "}
                        {formatBytes(suspect.sizeBytes)}
                      </p>
                      <div className="mt-2 flex gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => suspectInputRef.current?.click()}
                        >
                          Change Image
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={clearSuspect}>
                          Clear
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <Search className="h-7 w-7 text-secondary" aria-hidden="true" />
                    <p className="mt-2.5 text-sm font-medium text-white">
                      Drop suspect / reference image here
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Instant client-side perceptual hash &amp; embedding search
                    </p>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      className="mt-3"
                      loading={suspectProcessing}
                      onClick={() => suspectInputRef.current?.click()}
                    >
                      Choose Reference Image
                    </Button>
                  </>
                )}
                <input
                  ref={suspectInputRef}
                  type="file"
                  aria-label="Upload suspect or reference image"
                  accept={SUPPORTED_LOCAL_IMAGE_TYPES.join(",")}
                  className="sr-only"
                  onChange={(e) => {
                    void handleSuspectFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>

              {/* Similarity Threshold Control */}
              <div className="rounded-xl border border-border bg-surface p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="similarity-threshold" className="font-medium text-white">
                    Minimum Similarity Threshold
                  </label>
                  <span className="font-mono font-semibold text-primary">{minSimilarity}%</span>
                </div>
                <input
                  id="similarity-threshold"
                  type="range"
                  min={40}
                  max={95}
                  step={5}
                  value={minSimilarity}
                  onChange={(e) => setMinSimilarity(Number(e.target.value))}
                  className="mt-2 w-full accent-primary"
                />
                <div className="mt-1 flex justify-between text-[11px] text-muted">
                  <span>40% (Broad)</span>
                  <span>60% (Balanced)</span>
                  <span>95% (Strict)</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Search Results Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Match Results</CardTitle>
                {searchResult ? (
                  <span className="text-xs text-muted">
                    {searchResult.searchedCount} searched in {searchResult.durationMs} ms
                  </span>
                ) : null}
              </div>
              <CardDescription>
                Ranked matches from your local IndexedDB collection
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!suspect ? (
                <p className="text-sm text-muted">
                  Upload a suspect or reference image above to compare against your saved collection.
                </p>
              ) : !searchResult || searchResult.matches.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-surface px-4 py-8 text-center">
                  <p className="text-sm font-medium text-white">
                    No matching image found in your collection
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {records.length === 0
                      ? "Your local collection is empty. Upload images on the left first."
                      : `No saved images met the ${minSimilarity}% similarity threshold. Try lowering the threshold.`}
                  </p>
                </div>
              ) : (
                <ul className="flex flex-col gap-3">
                  {searchResult.matches.map((match) => {
                    const badge = matchTypeBadgeLabel(match.matchType);
                    return (
                      <li
                        key={match.record.id}
                        className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-3 sm:flex-row sm:items-center"
                      >
                        <LocalThumbnail
                          imageId={match.record.id}
                          alt={match.record.name}
                          className="h-16 w-16 shrink-0 rounded-lg border border-border"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-medium text-white">
                              {match.record.name}
                            </p>
                            <span className="shrink-0 font-mono text-sm font-semibold text-primary">
                              {match.similarity}%
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-background">
                            <div
                              className="h-full bg-primary"
                              style={{ width: `${match.similarity}%` }}
                            />
                          </div>
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                            <span>
                              {match.record.width}&times;{match.record.height} &middot;{" "}
                              {formatBytes(match.record.sizeBytes)}
                            </span>
                            <div className="flex items-center gap-2">
                              <StatusBadge status={badge.status} label={badge.label} />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setCompareMatch(match)}
                              >
                                Compare
                              </Button>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Image Preview Modal */}
      {previewRecord ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewRecord.name}`}
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-card shadow-card">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <h3 className="truncate text-base font-semibold text-white">{previewRecord.name}</h3>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setPreviewRecord(null)}
                className="rounded-md p-1 text-muted hover:bg-elevated hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex max-h-[60vh] items-center justify-center bg-background p-4">
              <LocalThumbnail
                imageId={previewRecord.id}
                alt={previewRecord.name}
                fullResolution
                className="max-h-[54vh] max-w-full rounded-lg object-contain"
              />
            </div>
            <div className="grid gap-2 border-t border-border px-5 py-4 text-xs text-muted sm:grid-cols-2">
              <p>
                <span className="text-white">Dimensions:</span> {previewRecord.width}&times;
                {previewRecord.height} px
              </p>
              <p>
                <span className="text-white">Size &amp; Type:</span>{" "}
                {formatBytes(previewRecord.sizeBytes)} &middot; {previewRecord.mimeType}
              </p>
              <p>
                <span className="text-white">Added:</span>{" "}
                {new Date(previewRecord.createdAt).toLocaleString()}
              </p>
              <p className="truncate font-mono">
                <span className="font-sans text-white">SHA-256:</span>{" "}
                {previewRecord.sha256.slice(0, 16)}&hellip;
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {/* Side-by-Side Comparison Modal */}
      {compareMatch && suspect ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Side-by-side image comparison"
        >
          <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-border bg-card shadow-card">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div className="flex items-center gap-3">
                <h3 className="text-base font-semibold text-white">Visual Comparison</h3>
                <span className="font-mono text-sm font-semibold text-primary">
                  {compareMatch.similarity}% similarity
                </span>
              </div>
              <button
                type="button"
                aria-label="Close comparison"
                onClick={() => setCompareMatch(null)}
                className="rounded-md p-1 text-muted hover:bg-elevated hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <p className="text-xs font-medium text-muted">Suspect / Reference Image</p>
                <img
                  src={suspect.previewUrl}
                  alt={suspect.fileName}
                  className="aspect-square w-full rounded-xl border border-border bg-background object-contain"
                />
                <p className="truncate text-xs text-white">{suspect.fileName}</p>
              </div>
              <div className="flex flex-col gap-2">
                <p className="text-xs font-medium text-muted">Matched Collection Image</p>
                <LocalThumbnail
                  imageId={compareMatch.record.id}
                  alt={compareMatch.record.name}
                  fullResolution
                  className="aspect-square w-full rounded-xl border border-border bg-background object-contain"
                />
                <p className="truncate text-xs text-white">{compareMatch.record.name}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3 text-xs text-muted">
              <span>
                Perceptual Hash: {Math.round(compareMatch.hashSimilarity * 100)}% &middot; Visual
                Embedding: {Math.round(compareMatch.embeddingSimilarity * 100)}%
              </span>
              <span>
                {compareMatch.record.width}&times;{compareMatch.record.height} &middot;{" "}
                {formatBytes(compareMatch.record.sizeBytes)}
              </span>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={clearAllOpen}
        onOpenChange={setClearAllOpen}
        title="Clear local collection?"
        description="This permanently deletes all saved images, thumbnails, hashes, and embeddings from your browser's IndexedDB storage."
        affectedDataNotice="All locally stored collection images and their perceptual search index will be permanently removed from this browser."
        confirmLabel="Clear All Images"
        destructive
        onConfirm={() => void handleClearAll()}
      />
    </div>
  );
}
