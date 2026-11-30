export const SUPPORTED_LOCAL_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/bmp",
  "image/avif",
] as const;

export const MAX_LOCAL_IMAGE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB per image
export const MAX_THUMBNAIL_EDGE_PX = 320;
export const EMBEDDING_DIM = 64;

const EXTENSION_MIME_MAP: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  bmp: "image/bmp",
  avif: "image/avif",
};

export interface PerceptualSignature {
  dhashHi: number;
  dhashLo: number;
  ahashHi: number;
  ahashLo: number;
  embedding: number[]; // length EMBEDDING_DIM, L2-normalized
}

export interface ExtractedImageData {
  sha256: string;
  width: number;
  height: number;
  mimeType: string;
  signature: PerceptualSignature;
  thumbnailBlob: Blob;
}

export interface SearchableImageRecord {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  sha256: string;
  createdAt: number;
  signature: PerceptualSignature;
}

export interface ImageMatchResult {
  record: SearchableImageRecord;
  similarity: number; // 0..100 integer percentage
  hashSimilarity: number; // 0..1
  embeddingSimilarity: number; // 0..1
  matchType: "exact" | "near-exact" | "high" | "visual";
}

export interface SearchExecutionResult {
  matches: ImageMatchResult[];
  searchedCount: number;
  durationMs: number;
}

/**
 * Resolves and validates an image file's MIME type using both `file.type` and extension fallback.
 */
export function resolveSupportedMimeType(file: Pick<File, "name" | "type">): string | null {
  const normalized = file.type.toLowerCase().trim();
  if ((SUPPORTED_LOCAL_IMAGE_TYPES as readonly string[]).includes(normalized)) {
    return normalized;
  }
  const dotIdx = file.name.lastIndexOf(".");
  if (dotIdx >= 0) {
    const ext = file.name.slice(dotIdx + 1).toLowerCase();
    const mapped = EXTENSION_MIME_MAP[ext];
    if (mapped) return mapped;
  }
  return null;
}

/**
 * Computes SHA-256 hex digest of a File or Blob entirely in the browser.
 */
export async function computeFileSha256(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  if (typeof crypto === "undefined" || !crypto.subtle) {
    throw new Error("Web Crypto API is unavailable in this browser context.");
  }
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Fast 32-bit population count (SWAR algorithm).
 */
export function popcount32(n: number): number {
  let x = n >>> 0;
  x = x - ((x >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

export function hammingDistance64(aHi: number, aLo: number, bHi: number, bLo: number): number {
  return popcount32(aHi ^ bHi) + popcount32(aLo ^ bLo);
}

/**
 * Computes 64-bit dHash from a 9x8 RGBA pixel buffer.
 */
export function computeDHashFrom9x8Rgba(rgba: Uint8ClampedArray | Uint8Array): {
  hi: number;
  lo: number;
} {
  const gray = new Float32Array(9 * 8);
  for (let i = 0; i < 72; i++) {
    const idx = i * 4;
    gray[i] = 0.299 * rgba[idx]! + 0.587 * rgba[idx + 1]! + 0.114 * rgba[idx + 2]!;
  }

  let hi = 0;
  let lo = 0;
  let bitIndex = 0;
  for (let y = 0; y < 8; y++) {
    const rowOffset = y * 9;
    for (let x = 0; x < 8; x++) {
      const bit = gray[rowOffset + x]! > gray[rowOffset + x + 1]! ? 1 : 0;
      if (bitIndex < 32) {
        hi = (hi << 1) | bit;
      } else {
        lo = (lo << 1) | bit;
      }
      bitIndex++;
    }
  }
  return { hi: hi >>> 0, lo: lo >>> 0 };
}

/**
 * Computes 64-bit aHash from an 8x8 RGBA pixel buffer.
 */
export function computeAHashFrom8x8Rgba(rgba: Uint8ClampedArray | Uint8Array): {
  hi: number;
  lo: number;
} {
  const gray = new Float32Array(64);
  let sum = 0;
  for (let i = 0; i < 64; i++) {
    const idx = i * 4;
    const lum = 0.299 * rgba[idx]! + 0.587 * rgba[idx + 1]! + 0.114 * rgba[idx + 2]!;
    gray[i] = lum;
    sum += lum;
  }
  const mean = sum / 64;

  let hi = 0;
  let lo = 0;
  for (let i = 0; i < 64; i++) {
    const bit = gray[i]! >= mean ? 1 : 0;
    if (i < 32) {
      hi = (hi << 1) | bit;
    } else {
      lo = (lo << 1) | bit;
    }
  }
  return { hi: hi >>> 0, lo: lo >>> 0 };
}

/**
 * Computes a 64-dimensional L2-normalized spatial + color histogram embedding
 * from a 16x16 RGBA pixel buffer.
 * - Dims 0..47: 4x4 spatial grid of zero-centered RGB deviations (structural color layout)
 * - Dims 48..55: 8-bin luminance histogram
 * - Dims 56..63: 8-bin hue/saturation distribution
 */
export function computeEmbeddingFrom16x16Rgba(rgba: Uint8ClampedArray | Uint8Array): number[] {
  const vec = new Float32Array(EMBEDDING_DIM);
  const cellR = new Float32Array(16);
  const cellG = new Float32Array(16);
  const cellB = new Float32Array(16);

  let meanR = 0;
  let meanG = 0;
  let meanB = 0;

  for (let y = 0; y < 16; y++) {
    const cy = y >> 2;
    for (let x = 0; x < 16; x++) {
      const cx = x >> 2;
      const cellIdx = cy * 4 + cx;
      const pxIdx = (y * 16 + x) * 4;

      const r = rgba[pxIdx]! / 255;
      const g = rgba[pxIdx + 1]! / 255;
      const b = rgba[pxIdx + 2]! / 255;

      meanR += r;
      meanG += g;
      meanB += b;

      cellR[cellIdx] = (cellR[cellIdx] ?? 0) + r / 16;
      cellG[cellIdx] = (cellG[cellIdx] ?? 0) + g / 16;
      cellB[cellIdx] = (cellB[cellIdx] ?? 0) + b / 16;

      // Luminance bin (0..7)
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const lumBin = Math.min(7, Math.floor(lum * 8));
      vec[48 + lumBin] = (vec[48 + lumBin] ?? 0) + 1 / 256;

      // Dominant chroma/hue bin (0..7)
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const delta = maxC - minC;
      let hueBin = 0;
      if (delta > 0.08) {
        let hue = 0;
        if (maxC === r) {
          hue = ((g - b) / delta) % 6;
        } else if (maxC === g) {
          hue = (b - r) / delta + 2;
        } else {
          hue = (r - g) / delta + 4;
        }
        if (hue < 0) hue += 6;
        hueBin = Math.min(7, Math.floor((hue / 6) * 8));
      } else {
        // Low saturation -> map into neutral bin based on brightness
        hueBin = lum > 0.5 ? 7 : 0;
      }
      vec[56 + hueBin] = (vec[56 + hueBin] ?? 0) + 1 / 256;
    }
  }

  meanR /= 256;
  meanG /= 256;
  meanB /= 256;

  // Zero-center spatial RGB so unrelated images do not inflate cosine similarity
  for (let c = 0; c < 16; c++) {
    vec[c * 3] = cellR[c]! - meanR;
    vec[c * 3 + 1] = cellG[c]! - meanG;
    vec[c * 3 + 2] = cellB[c]! - meanB;
  }

  // Weight histogram gently relative to spatial contrast
  for (let i = 48; i < 64; i++) {
    vec[i] = (vec[i]! - 0.125) * 1.5;
  }

  let normSq = 0;
  for (let i = 0; i < EMBEDDING_DIM; i++) {
    normSq += vec[i]! * vec[i]!;
  }
  const norm = Math.sqrt(normSq) || 1;
  const result = new Array<number>(EMBEDDING_DIM);
  for (let i = 0; i < EMBEDDING_DIM; i++) {
    result[i] = vec[i]! / norm;
  }
  return result;
}

export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i]! * b[i]!;
  }
  return Math.max(0, Math.min(1, dot));
}

export function scoreSignaturePair(
  querySha256: string,
  querySig: PerceptualSignature,
  target: SearchableImageRecord,
): ImageMatchResult {
  if (querySha256 && querySha256 === target.sha256) {
    return {
      record: target,
      similarity: 100,
      hashSimilarity: 1,
      embeddingSimilarity: 1,
      matchType: "exact",
    };
  }

  const dDist = hammingDistance64(
    querySig.dhashHi,
    querySig.dhashLo,
    target.signature.dhashHi,
    target.signature.dhashLo,
  );
  const aDist = hammingDistance64(
    querySig.ahashHi,
    querySig.ahashLo,
    target.signature.ahashHi,
    target.signature.ahashLo,
  );

  const dSim = 1 - dDist / 64;
  const aSim = 1 - aDist / 64;
  const hashSimilarity = 0.65 * dSim + 0.35 * aSim;
  const embeddingSimilarity = cosineSimilarity(querySig.embedding, target.signature.embedding);

  const combined = 0.55 * hashSimilarity + 0.45 * embeddingSimilarity;
  const similarity = Math.max(0, Math.min(99, Math.round(combined * 100)));

  let matchType: ImageMatchResult["matchType"] = "visual";
  if (similarity >= 90) {
    matchType = "near-exact";
  } else if (similarity >= 75) {
    matchType = "high";
  }

  return {
    record: target,
    similarity,
    hashSimilarity,
    embeddingSimilarity,
    matchType,
  };
}

/**
 * In-memory multi-band LSH + typed-array index for fast client-side similarity search.
 */
export class LocalImageSearchIndex {
  private records: SearchableImageRecord[] = [];
  private sha256Map = new Map<string, number>();
  private bands: [Map<number, number[]>, Map<number, number[]>, Map<number, number[]>, Map<number, number[]>] = [
    new Map(),
    new Map(),
    new Map(),
    new Map(),
  ];

  constructor(initialRecords: SearchableImageRecord[] = []) {
    this.rebuild(initialRecords);
  }

  get size(): number {
    return this.records.length;
  }

  hasSha256(sha256: string): boolean {
    return this.sha256Map.has(sha256);
  }

  rebuild(records: SearchableImageRecord[]): void {
    this.records = [];
    this.sha256Map.clear();
    for (const band of this.bands) band.clear();
    for (const rec of records) {
      this.add(rec);
    }
  }

  add(record: SearchableImageRecord): void {
    const idx = this.records.length;
    this.records.push(record);
    this.sha256Map.set(record.sha256, idx);

    const b0 = (record.signature.dhashHi >>> 16) & 0xffff;
    const b1 = record.signature.dhashHi & 0xffff;
    const b2 = (record.signature.dhashLo >>> 16) & 0xffff;
    const b3 = record.signature.dhashLo & 0xffff;
    const keys = [b0, b1, b2, b3];

    for (let i = 0; i < 4; i++) {
      const bucket = this.bands[i]!.get(keys[i]!);
      if (bucket) {
        bucket.push(idx);
      } else {
        this.bands[i]!.set(keys[i]!, [idx]);
      }
    }
  }

  search(
    querySha256: string,
    querySig: PerceptualSignature,
    options: { minSimilarity?: number; maxResults?: number } = {},
  ): SearchExecutionResult {
    const start = typeof performance !== "undefined" ? performance.now() : Date.now();
    const minSimilarity = options.minSimilarity ?? 60;
    const maxResults = options.maxResults ?? 24;

    if (this.records.length === 0) {
      return { matches: [], searchedCount: 0, durationMs: 0 };
    }

    const matches: ImageMatchResult[] = [];
    const exactIdx = querySha256 ? this.sha256Map.get(querySha256) : undefined;

    // Prioritize LSH band hits when collection is large, while scanning remaining items
    // if fewer than maxResults high-confidence candidates were found.
    const seen = new Set<number>();
    if (exactIdx !== undefined) {
      seen.add(exactIdx);
      matches.push(scoreSignaturePair(querySha256, querySig, this.records[exactIdx]!));
    }

    const qKeys = [
      (querySig.dhashHi >>> 16) & 0xffff,
      querySig.dhashHi & 0xffff,
      (querySig.dhashLo >>> 16) & 0xffff,
      querySig.dhashLo & 0xffff,
    ];

    for (let i = 0; i < 4; i++) {
      const bucket = this.bands[i]!.get(qKeys[i]!);
      if (!bucket) continue;
      for (const idx of bucket) {
        if (seen.has(idx)) continue;
        seen.add(idx);
        const scored = scoreSignaturePair(querySha256, querySig, this.records[idx]!);
        if (scored.similarity >= minSimilarity) {
          matches.push(scored);
        }
      }
    }

    // For collections up to 5000 items (or when LSH bucket hits < maxResults),
    // evaluate remaining records so color/embedding matches are never missed.
    if (this.records.length <= 5000 || matches.length < maxResults) {
      for (let idx = 0; idx < this.records.length; idx++) {
        if (seen.has(idx)) continue;
        const scored = scoreSignaturePair(querySha256, querySig, this.records[idx]!);
        if (scored.similarity >= minSimilarity) {
          matches.push(scored);
        }
      }
    }

    matches.sort((a, b) => b.similarity - a.similarity);
    const end = typeof performance !== "undefined" ? performance.now() : Date.now();

    return {
      matches: matches.slice(0, maxResults),
      searchedCount: this.records.length,
      durationMs: Math.max(0.1, Number((end - start).toFixed(2))),
    };
  }
}

async function decodeImageElement(
  file: Blob,
): Promise<{ width: number; height: number; source: CanvasImageSource; cleanup: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        source: bitmap,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  const url = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth,
        height: img.naturalHeight,
        source: img,
        cleanup: () => URL.revokeObjectURL(url),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Corrupted or unreadable image file."));
    };
    img.src = url;
  });
}

function sampleCanvasRgba(
  source: CanvasImageSource,
  width: number,
  height: number,
): Uint8ClampedArray {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    throw new Error("Canvas 2D context is unavailable.");
  }
  ctx.drawImage(source, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height).data;
}

async function renderThumbnailBlob(
  source: CanvasImageSource,
  naturalWidth: number,
  naturalHeight: number,
  fallbackMime: string,
): Promise<Blob> {
  const scale = Math.min(1, MAX_THUMBNAIL_EDGE_PX / Math.max(naturalWidth, naturalHeight));
  const w = Math.max(1, Math.round(naturalWidth * scale));
  const h = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context is unavailable.");
  }
  ctx.drawImage(source, 0, 0, w, h);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        canvas.toBlob(
          (fallback) => {
            if (fallback) resolve(fallback);
            else reject(new Error("Failed to generate image thumbnail."));
          },
          "image/png",
        );
      },
      fallbackMime === "image/png" ? "image/png" : "image/webp",
      0.82,
    );
  });
}

/**
 * Extracts SHA-256, dimensions, perceptual hashes, 64-dim embedding, and a compact thumbnail
 * from a browser File/Blob without making any network requests.
 */
export async function extractImageFeatures(file: File): Promise<ExtractedImageData> {
  const mimeType = resolveSupportedMimeType(file);
  if (!mimeType) {
    throw new Error(`Unsupported file format (${file.type || file.name}).`);
  }
  if (file.size === 0) {
    throw new Error("File is empty (0 bytes).");
  }
  if (file.size > MAX_LOCAL_IMAGE_SIZE_BYTES) {
    throw new Error("File exceeds the 25 MB per-image limit.");
  }

  const sha256 = await computeFileSha256(file);
  const decoded = await decodeImageElement(file);

  try {
    if (decoded.width < 1 || decoded.height < 1) {
      throw new Error("Image has invalid dimensions.");
    }

    const rgba9x8 = sampleCanvasRgba(decoded.source, 9, 8);
    const rgba8x8 = sampleCanvasRgba(decoded.source, 8, 8);
    const rgba16x16 = sampleCanvasRgba(decoded.source, 16, 16);

    const dhash = computeDHashFrom9x8Rgba(rgba9x8);
    const ahash = computeAHashFrom8x8Rgba(rgba8x8);
    const embedding = computeEmbeddingFrom16x16Rgba(rgba16x16);
    const thumbnailBlob = await renderThumbnailBlob(
      decoded.source,
      decoded.width,
      decoded.height,
      mimeType,
    );

    return {
      sha256,
      width: decoded.width,
      height: decoded.height,
      mimeType,
      signature: {
        dhashHi: dhash.hi,
        dhashLo: dhash.lo,
        ahashHi: ahash.hi,
        ahashLo: ahash.lo,
        embedding,
      },
      thumbnailBlob,
    };
  } finally {
    decoded.cleanup();
  }
}
