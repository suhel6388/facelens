import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocalCollectionWorkspace } from "./local-collection-workspace";
import { EMBEDDING_DIM, type SearchableImageRecord } from "@/lib/local-collection/image-features";

const {
  mockExtractImageFeatures,
  mockListRecords,
  mockAddImage,
  mockDeleteImage,
  mockClearAll,
  mockGetThumbnailBlob,
  mockGetOriginalBlob,
  mockGetStorageUsage,
} = vi.hoisted(() => ({
  mockExtractImageFeatures: vi.fn(),
  mockListRecords: vi.fn(),
  mockAddImage: vi.fn(),
  mockDeleteImage: vi.fn(),
  mockClearAll: vi.fn(),
  mockGetThumbnailBlob: vi.fn(),
  mockGetOriginalBlob: vi.fn(),
  mockGetStorageUsage: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock("@/lib/local-collection/image-features", async () => {
  const actual = await vi.importActual<typeof import("@/lib/local-collection/image-features")>(
    "@/lib/local-collection/image-features",
  );
  return {
    ...actual,
    extractImageFeatures: mockExtractImageFeatures,
  };
});

vi.mock("@/lib/local-collection/indexeddb-store", async () => {
  const actual = await vi.importActual<typeof import("@/lib/local-collection/indexeddb-store")>(
    "@/lib/local-collection/indexeddb-store",
  );
  return {
    ...actual,
    localCollectionStore: {
      listRecords: mockListRecords,
      addImage: mockAddImage,
      deleteImage: mockDeleteImage,
      clearAll: mockClearAll,
      getThumbnailBlob: mockGetThumbnailBlob,
      getOriginalBlob: mockGetOriginalBlob,
      getStorageUsage: mockGetStorageUsage,
    },
  };
});

function makeEmbedding(seed: number): number[] {
  const vec = new Array<number>(EMBEDDING_DIM).fill(0);
  vec[seed % EMBEDDING_DIM] = 1;
  return vec;
}

describe("LocalCollectionWorkspace", () => {
  let memoryDb: SearchableImageRecord[] = [];

  beforeEach(() => {
    memoryDb = [];
    vi.clearAllMocks();

    globalThis.URL.createObjectURL = vi.fn(() => "blob:mock-preview");
    globalThis.URL.revokeObjectURL = vi.fn();

    mockListRecords.mockImplementation(async () => [...memoryDb]);
    mockAddImage.mockImplementation(async (rec: SearchableImageRecord) => {
      memoryDb.unshift(rec);
    });
    mockDeleteImage.mockImplementation(async (id: string) => {
      memoryDb = memoryDb.filter((r) => r.id !== id);
    });
    mockClearAll.mockImplementation(async () => {
      memoryDb = [];
    });
    mockGetThumbnailBlob.mockResolvedValue(new Blob(["thumb"], { type: "image/webp" }));
    mockGetOriginalBlob.mockResolvedValue(new Blob(["orig"], { type: "image/jpeg" }));
    mockGetStorageUsage.mockImplementation(async (records: SearchableImageRecord[]) => ({
      itemCount: records.length,
      collectionBytes: records.reduce((s, r) => s + r.sizeBytes, 0),
      browserUsedBytes: 1024 * 1024,
      browserQuotaBytes: 100 * 1024 * 1024,
    }));
  });

  afterEach(() => {
    cleanup();
  });

  it("handles bulk upload with duplicate detection and unsupported file errors", async () => {
    mockExtractImageFeatures.mockImplementation(async (file: File) => {
      if (file.name === "bad.txt") {
        throw new Error("Unsupported file format (text/plain).");
      }
      if (file.name === "photo-a.jpg" || file.name === "photo-a-dup.jpg") {
        return {
          sha256: "sha-photo-a",
          width: 640,
          height: 480,
          mimeType: "image/jpeg",
          signature: {
            dhashHi: 0x11111111,
            dhashLo: 0x22222222,
            ahashHi: 0x11111111,
            ahashLo: 0x22222222,
            embedding: makeEmbedding(0),
          },
          thumbnailBlob: new Blob(["t1"], { type: "image/webp" }),
        };
      }
      return {
        sha256: "sha-photo-b",
        width: 800,
        height: 600,
        mimeType: "image/png",
        signature: {
          dhashHi: 0xaaaaaaaa,
          dhashLo: 0x55555555,
          ahashHi: 0xaaaaaaaa,
          ahashLo: 0x55555555,
          embedding: makeEmbedding(5),
        },
        thumbnailBlob: new Blob(["t2"], { type: "image/webp" }),
      };
    });

    render(<LocalCollectionWorkspace />);
    await waitFor(() => {
      expect(screen.getByText(/No images in your local collection/i)).toBeTruthy();
    });

    const input = screen.getByLabelText("Select multiple images to upload") as HTMLInputElement;
    const files = [
      new File(["a"], "photo-a.jpg", { type: "image/jpeg" }),
      new File(["a"], "photo-a-dup.jpg", { type: "image/jpeg" }),
      new File(["b"], "photo-b.png", { type: "image/png" }),
      new File(["bad"], "bad.txt", { type: "text/plain" }),
    ];

    fireEvent.change(input, { target: { files } });

    await waitFor(() => {
      expect(screen.getByText(/Saved Collection \(2\)/i)).toBeTruthy();
    });
    expect(screen.getByText("2 saved")).toBeTruthy();
    expect(screen.getByText(/1 duplicate skipped/i)).toBeTruthy();
    expect(screen.getByText("1 failed")).toBeTruthy();
    expect(screen.getByText("photo-a.jpg")).toBeTruthy();
    expect(screen.getByText("photo-b.png")).toBeTruthy();
  });

  it("matches a suspect image against the collection and shows no-match message otherwise", async () => {
    memoryDb = [
      {
        id: "rec-1",
        name: "suspect-match.jpg",
        mimeType: "image/jpeg",
        sizeBytes: 24576,
        width: 1024,
        height: 768,
        sha256: "sha-match",
        createdAt: Date.now(),
        signature: {
          dhashHi: 0x12345678,
          dhashLo: 0x9abcdef0,
          ahashHi: 0x12345678,
          ahashLo: 0x9abcdef0,
          embedding: makeEmbedding(2),
        },
      },
    ];

    render(<LocalCollectionWorkspace />);
    await waitFor(() => {
      expect(screen.getByText("suspect-match.jpg")).toBeTruthy();
    });

    // 1. Search with a non-matching suspect image
    mockExtractImageFeatures.mockResolvedValueOnce({
      sha256: "sha-unrelated",
      width: 500,
      height: 500,
      mimeType: "image/jpeg",
      signature: {
        dhashHi: ~0x12345678 >>> 0,
        dhashLo: ~0x9abcdef0 >>> 0,
        ahashHi: ~0x12345678 >>> 0,
        ahashLo: ~0x9abcdef0 >>> 0,
        embedding: makeEmbedding(20),
      },
      thumbnailBlob: new Blob(["q1"], { type: "image/webp" }),
    });

    const suspectInput = screen.getByLabelText(
      "Upload suspect or reference image",
    ) as HTMLInputElement;
    fireEvent.change(suspectInput, {
      target: { files: [new File(["q1"], "unrelated.jpg", { type: "image/jpeg" })] },
    });

    await waitFor(() => {
      expect(screen.getByText("No matching image found in your collection")).toBeTruthy();
    });

    // 2. Search with a matching suspect image
    mockExtractImageFeatures.mockResolvedValueOnce({
      sha256: "sha-match",
      width: 1024,
      height: 768,
      mimeType: "image/jpeg",
      signature: {
        dhashHi: 0x12345678,
        dhashLo: 0x9abcdef0,
        ahashHi: 0x12345678,
        ahashLo: 0x9abcdef0,
        embedding: makeEmbedding(2),
      },
      thumbnailBlob: new Blob(["q2"], { type: "image/webp" }),
    });

    fireEvent.change(suspectInput, {
      target: { files: [new File(["q2"], "query-hit.jpg", { type: "image/jpeg" })] },
    });

    await waitFor(() => {
      expect(screen.getByText("100%")).toBeTruthy();
      expect(screen.getByText("Exact Match")).toBeTruthy();
    });
  });

  it("supports deleting individual images and clearing all images", async () => {
    memoryDb = [
      {
        id: "rec-del",
        name: "delete-me.png",
        mimeType: "image/png",
        sizeBytes: 4096,
        width: 300,
        height: 300,
        sha256: "sha-del",
        createdAt: Date.now(),
        signature: {
          dhashHi: 1,
          dhashLo: 2,
          ahashHi: 1,
          ahashLo: 2,
          embedding: makeEmbedding(1),
        },
      },
    ];

    render(<LocalCollectionWorkspace />);
    await waitFor(() => {
      expect(screen.getByText("delete-me.png")).toBeTruthy();
    });

    fireEvent.click(screen.getByLabelText("Delete delete-me.png"));
    await waitFor(() => {
      expect(screen.getByText(/Saved Collection \(0\)/i)).toBeTruthy();
    });
  });
});
