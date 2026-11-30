import { describe, expect, it } from "vitest";
import {
  EMBEDDING_DIM,
  LocalImageSearchIndex,
  computeAHashFrom8x8Rgba,
  computeDHashFrom9x8Rgba,
  computeEmbeddingFrom16x16Rgba,
  cosineSimilarity,
  hammingDistance64,
  popcount32,
  resolveSupportedMimeType,
  scoreSignaturePair,
  type SearchableImageRecord,
} from "./image-features";

function makeGradientRgba(width: number, height: number, offset = 0): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      data[idx] = Math.min(255, Math.max(0, Math.round((x / width) * 200) + offset));
      data[idx + 1] = Math.min(255, Math.max(0, Math.round((y / height) * 200) + offset));
      data[idx + 2] = 60;
      data[idx + 3] = 255;
    }
  }
  return data;
}

function makeInvertedGradientRgba(width: number, height: number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      data[idx] = 255 - Math.round((x / width) * 200);
      data[idx + 1] = 255 - Math.round((y / height) * 200);
      data[idx + 2] = 200;
      data[idx + 3] = 255;
    }
  }
  return data;
}

function buildRecord(id: string, sha256: string, offset = 0, inverted = false): SearchableImageRecord {
  const rgba9x8 = inverted ? makeInvertedGradientRgba(9, 8) : makeGradientRgba(9, 8, offset);
  const rgba8x8 = inverted ? makeInvertedGradientRgba(8, 8) : makeGradientRgba(8, 8, offset);
  const rgba16x16 = inverted ? makeInvertedGradientRgba(16, 16) : makeGradientRgba(16, 16, offset);

  const dhash = computeDHashFrom9x8Rgba(rgba9x8);
  const ahash = computeAHashFrom8x8Rgba(rgba8x8);
  const embedding = computeEmbeddingFrom16x16Rgba(rgba16x16);

  return {
    id,
    name: `${id}.jpg`,
    mimeType: "image/jpeg",
    sizeBytes: 12000,
    width: 800,
    height: 600,
    sha256,
    createdAt: Date.now(),
    signature: {
      dhashHi: dhash.hi,
      dhashLo: dhash.lo,
      ahashHi: ahash.hi,
      ahashLo: ahash.lo,
      embedding,
    },
  };
}

describe("image-features", () => {
  it("validates supported MIME types and rejects unsupported files", () => {
    expect(resolveSupportedMimeType({ name: "photo.jpg", type: "image/jpeg" })).toBe("image/jpeg");
    expect(resolveSupportedMimeType({ name: "scan.WEBP", type: "" })).toBe("image/webp");
    expect(resolveSupportedMimeType({ name: "doc.pdf", type: "application/pdf" })).toBeNull();
    expect(resolveSupportedMimeType({ name: "notes.txt", type: "text/plain" })).toBeNull();
  });

  it("computes accurate popcount32 and 64-bit hamming distance", () => {
    expect(popcount32(0)).toBe(0);
    expect(popcount32(0xffffffff)).toBe(32);
    expect(hammingDistance64(0xffffffff, 0, 0xffffffff, 0)).toBe(0);
    expect(hammingDistance64(0xffffffff, 0xffffffff, 0, 0)).toBe(64);
  });

  it("produces L2-normalized 64-dim embeddings with high similarity for brightness-shifted variants", () => {
    const base = computeEmbeddingFrom16x16Rgba(makeGradientRgba(16, 16, 0));
    const shifted = computeEmbeddingFrom16x16Rgba(makeGradientRgba(16, 16, 20));
    const inverted = computeEmbeddingFrom16x16Rgba(makeInvertedGradientRgba(16, 16));

    expect(base).toHaveLength(EMBEDDING_DIM);
    const norm = Math.sqrt(base.reduce((acc, v) => acc + v * v, 0));
    expect(norm).toBeCloseTo(1, 4);

    expect(cosineSimilarity(base, shifted)).toBeGreaterThan(0.9);
    expect(cosineSimilarity(base, inverted)).toBeLessThan(0.3);
  });

  it("scores exact, near-exact, and non-matching images accurately", () => {
    const target = buildRecord("img-1", "sha-1", 0, false);
    const shiftedQuery = buildRecord("q-shift", "sha-different", 15, false);
    const invertedQuery = buildRecord("q-inv", "sha-inv", 0, true);

    const exactScore = scoreSignaturePair("sha-1", target.signature, target);
    expect(exactScore.similarity).toBe(100);
    expect(exactScore.matchType).toBe("exact");

    const variantScore = scoreSignaturePair("sha-different", shiftedQuery.signature, target);
    expect(variantScore.similarity).toBeGreaterThanOrEqual(80);

    const nonMatchScore = scoreSignaturePair("sha-inv", invertedQuery.signature, target);
    expect(nonMatchScore.similarity).toBeLessThan(45);
  });

  it("indexes records for fast duplicate lookup and similarity search across 1,000 images", () => {
    const records: SearchableImageRecord[] = [];
    for (let i = 0; i < 999; i++) {
      records.push(buildRecord(`inv-${i}`, `sha-inv-${i}`, 0, true));
    }
    const target = buildRecord("target", "sha-target", 0, false);
    records.push(target);

    const index = new LocalImageSearchIndex(records);
    expect(index.size).toBe(1000);
    expect(index.hasSha256("sha-target")).toBe(true);
    expect(index.hasSha256("sha-missing")).toBe(false);

    const query = buildRecord("query", "sha-query-variant", 10, false);
    const res = index.search(query.sha256, query.signature, { minSimilarity: 60 });

    expect(res.searchedCount).toBe(1000);
    expect(res.matches).toHaveLength(1);
    expect(res.matches[0]!.record.id).toBe("target");
    expect(res.matches[0]!.similarity).toBeGreaterThanOrEqual(80);
  });
});
