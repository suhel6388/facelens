import type { SearchableImageRecord } from "./image-features";

const DB_NAME = "facelens_local_collection_v1";
const DB_VERSION = 1;
const RECORDS_STORE = "records";
const BLOBS_STORE = "blobs";

export type LocalStorageErrorCode =
  | "INDEXEDDB_UNAVAILABLE"
  | "PERMISSION_DENIED"
  | "QUOTA_EXCEEDED"
  | "DUPLICATE_IMAGE"
  | "STORAGE_ERROR";

export class LocalStorageError extends Error {
  readonly code: LocalStorageErrorCode;

  constructor(code: LocalStorageErrorCode, message: string) {
    super(message);
    this.name = "LocalStorageError";
    this.code = code;
  }
}

export interface StoredBlobEntry {
  id: string;
  originalBlob: Blob;
  thumbnailBlob: Blob;
}

export interface StorageUsageStats {
  itemCount: number;
  collectionBytes: number;
  browserUsedBytes: number | null;
  browserQuotaBytes: number | null;
}

function classifyDomError(err: unknown, fallbackMessage: string): LocalStorageError {
  if (err instanceof LocalStorageError) return err;
  const domErr = err as { name?: string; code?: number; message?: string } | null;
  const name = domErr?.name ?? "";

  if (
    name === "QuotaExceededError" ||
    name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    domErr?.code === 22
  ) {
    return new LocalStorageError(
      "QUOTA_EXCEEDED",
      "Browser storage quota reached. Delete some images or clear the collection to free space.",
    );
  }
  if (name === "SecurityError" || name === "InvalidAccessError") {
    return new LocalStorageError(
      "PERMISSION_DENIED",
      "Browser denied access to IndexedDB storage (check private browsing or site permissions).",
    );
  }
  if (name === "ConstraintError") {
    return new LocalStorageError(
      "DUPLICATE_IMAGE",
      "This image is already saved in your local collection.",
    );
  }
  return new LocalStorageError("STORAGE_ERROR", domErr?.message || fallbackMessage);
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return Promise.reject(
      new LocalStorageError(
        "INDEXEDDB_UNAVAILABLE",
        "IndexedDB is not available in this browser environment.",
      ),
    );
  }

  return new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (err) {
      reject(classifyDomError(err, "Unable to open browser IndexedDB storage."));
      return;
    }

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(RECORDS_STORE)) {
        const recordStore = db.createObjectStore(RECORDS_STORE, { keyPath: "id" });
        recordStore.createIndex("by_sha256", "sha256", { unique: true });
        recordStore.createIndex("by_createdAt", "createdAt", { unique: false });
      }
      if (!db.objectStoreNames.contains(BLOBS_STORE)) {
        db.createObjectStore(BLOBS_STORE, { keyPath: "id" });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(classifyDomError(request.error, "Failed to open IndexedDB database."));
    };

    request.onblocked = () => {
      reject(
        new LocalStorageError(
          "PERMISSION_DENIED",
          "IndexedDB upgrade is blocked by another open tab. Please close other tabs and retry.",
        ),
      );
    };
  });
}

function requestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(classifyDomError(req.error, "IndexedDB request failed."));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(classifyDomError(tx.error, "IndexedDB transaction failed."));
    tx.onabort = () => reject(classifyDomError(tx.error, "IndexedDB transaction was aborted."));
  });
}

export const localCollectionStore = {
  async listRecords(): Promise<SearchableImageRecord[]> {
    const db = await openDatabase();
    try {
      const tx = db.transaction(RECORDS_STORE, "readonly");
      const store = tx.objectStore(RECORDS_STORE);
      const records = await requestToPromise<SearchableImageRecord[]>(store.getAll());
      await transactionDone(tx);
      return records.sort((a, b) => b.createdAt - a.createdAt);
    } finally {
      db.close();
    }
  },

  async findBySha256(sha256: string): Promise<SearchableImageRecord | null> {
    const db = await openDatabase();
    try {
      const tx = db.transaction(RECORDS_STORE, "readonly");
      const index = tx.objectStore(RECORDS_STORE).index("by_sha256");
      const result = await requestToPromise<SearchableImageRecord | undefined>(index.get(sha256));
      await transactionDone(tx);
      return result ?? null;
    } finally {
      db.close();
    }
  },

  async addImage(
    record: SearchableImageRecord,
    originalBlob: Blob,
    thumbnailBlob: Blob,
  ): Promise<void> {
    const db = await openDatabase();
    try {
      const tx = db.transaction([RECORDS_STORE, BLOBS_STORE], "readwrite");
      const recordStore = tx.objectStore(RECORDS_STORE);
      const blobStore = tx.objectStore(BLOBS_STORE);

      recordStore.add(record);
      blobStore.add({
        id: record.id,
        originalBlob,
        thumbnailBlob,
      } satisfies StoredBlobEntry);

      await transactionDone(tx);
    } finally {
      db.close();
    }
  },

  async getBlobEntry(id: string): Promise<StoredBlobEntry | null> {
    const db = await openDatabase();
    try {
      const tx = db.transaction(BLOBS_STORE, "readonly");
      const result = await requestToPromise<StoredBlobEntry | undefined>(
        tx.objectStore(BLOBS_STORE).get(id),
      );
      await transactionDone(tx);
      return result ?? null;
    } finally {
      db.close();
    }
  },

  async getThumbnailBlob(id: string): Promise<Blob | null> {
    const entry = await this.getBlobEntry(id);
    return entry?.thumbnailBlob ?? entry?.originalBlob ?? null;
  },

  async getOriginalBlob(id: string): Promise<Blob | null> {
    const entry = await this.getBlobEntry(id);
    return entry?.originalBlob ?? entry?.thumbnailBlob ?? null;
  },

  async deleteImage(id: string): Promise<void> {
    const db = await openDatabase();
    try {
      const tx = db.transaction([RECORDS_STORE, BLOBS_STORE], "readwrite");
      tx.objectStore(RECORDS_STORE).delete(id);
      tx.objectStore(BLOBS_STORE).delete(id);
      await transactionDone(tx);
    } finally {
      db.close();
    }
  },

  async clearAll(): Promise<void> {
    const db = await openDatabase();
    try {
      const tx = db.transaction([RECORDS_STORE, BLOBS_STORE], "readwrite");
      tx.objectStore(RECORDS_STORE).clear();
      tx.objectStore(BLOBS_STORE).clear();
      await transactionDone(tx);
    } finally {
      db.close();
    }
  },

  async getStorageUsage(records: readonly SearchableImageRecord[]): Promise<StorageUsageStats> {
    const collectionBytes = records.reduce((sum, rec) => sum + rec.sizeBytes, 0);
    let browserUsedBytes: number | null = null;
    let browserQuotaBytes: number | null = null;

    if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
      try {
        const estimate = await navigator.storage.estimate();
        if (typeof estimate.usage === "number") browserUsedBytes = estimate.usage;
        if (typeof estimate.quota === "number") browserQuotaBytes = estimate.quota;
      } catch {
        // Ignore estimate errors in restricted contexts
      }
    }

    return {
      itemCount: records.length,
      collectionBytes,
      browserUsedBytes,
      browserQuotaBytes,
    };
  },
};

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, idx);
  return `${value >= 10 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}
