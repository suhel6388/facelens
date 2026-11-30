"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Folder, HardDrive, Search, Upload } from "lucide-react";
import { RevealOnScroll, ScrollParallax } from "./editorial-motion";

const PREVIEW_GRID_PHOTOS = [
  "/50_male_passport_size_photos/12_rishabh_singh_22_bhopal.jpg",
  "/50_male_passport_size_photos/13_mayank_kumar_25_allahabad.jpg",
  "/50_male_passport_size_photos/14_tushar_yadav_23_fatehpur.jpg",
  "/50_male_passport_size_photos/15_harsh_gupta_26_azamgarh.jpg",
  "/50_male_passport_size_photos/16_nitish_kumar_24_sultanpur.jpg",
  "/50_male_passport_size_photos/17_karan_singh_22_barabanki.jpg",
  "/50_male_passport_size_photos/18_amit_patel_25_aligarh.jpg",
  "/50_male_passport_size_photos/19_pradeep_yadav_23_raebareli.jpg",
] as const;

const SAMPLE_COLLECTIONS = [
  {
    id: "archive-alpha",
    name: "Archive Alpha — Field Frames",
    count: 14,
    matches: [
      { id: "IMG_0412.JPG", dims: "1920x1080", similarity: 94, label: "Near-Exact" },
      { id: "IMG_0418.WEBP", dims: "1280x720", similarity: 86, label: "High Match" },
      { id: "IMG_0431.PNG", dims: "1024x1024", similarity: 74, label: "Visual Match" },
    ],
  },
  {
    id: "dataset-beta",
    name: "Dataset Beta — Reference Scans",
    count: 8,
    matches: [],
  },
] as const;

export function EditorialProductPreview() {
  const [selectedId, setSelectedId] = React.useState<string>("archive-alpha");
  const activeCollection =
    SAMPLE_COLLECTIONS.find((c) => c.id === selectedId) ?? SAMPLE_COLLECTIONS[0];

  return (
    <section
      aria-labelledby="preview-heading"
      className="border-b border-white/[0.14] bg-[#050505] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#858585]">
              WORKSPACE INTERFACE
            </p>
            <h2
              id="preview-heading"
              className="mt-3 font-display text-3xl font-bold uppercase tracking-[-0.02em] text-[#F4F4F4] sm:text-5xl"
            >
              DESIGNED FOR INVESTIGATIVE CLARITY
            </h2>
          </div>

          <Link
            href="/local-collection"
            className="group inline-flex items-center gap-2 self-start border border-white/25 bg-[#0B0B0B] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#F4F4F4] transition-colors hover:bg-[#151515]"
          >
            <span>Launch Live Workspace</span>
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <RevealOnScroll className="mt-12">
          <ScrollParallax speedY={-18} scaleRange={[0.96, 1]}>
          <div className="overflow-hidden border border-white/[0.14] bg-[#0B0B0B]">
            {/* Window Top Chrome */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.14] bg-[#050505] px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
                <span className="ml-3 font-mono text-[11px] text-[#858585]">
                  facelens.app/local-collection
                </span>
              </div>
              <div className="flex items-center gap-2">
                {SAMPLE_COLLECTIONS.map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => setSelectedId(col.id)}
                    className={`border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${
                      selectedId === col.id
                        ? "border-white/40 bg-[#151515] text-[#F4F4F4]"
                        : "border-white/10 bg-[#0B0B0B] text-[#858585] hover:text-[#F4F4F4]"
                    }`}
                  >
                    {col.id === "archive-alpha" ? "Sample: Matches" : "Sample: Empty State"}
                  </button>
                ))}
              </div>
            </div>

            {/* Application Shell Preview */}
            <div className="grid lg:grid-cols-12">
              {/* Dark Dashboard Sidebar */}
              <aside className="border-b border-white/[0.14] bg-[#050505] p-5 lg:col-span-3 lg:border-b-0 lg:border-r">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#858585]">
                  WORKSPACE
                </p>
                <ul className="mt-4 space-y-1.5 text-xs">
                  <li className="flex items-center gap-2.5 bg-[#151515] px-3 py-2 font-medium text-[#F4F4F4]">
                    <HardDrive className="h-3.5 w-3.5 text-[#D6D6D6]" aria-hidden="true" />
                    <span>Local Vault</span>
                  </li>
                  <li className="flex items-center gap-2.5 px-3 py-2 text-[#858585]">
                    <Folder className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Collections</span>
                  </li>
                  <li className="flex items-center gap-2.5 px-3 py-2 text-[#858585]">
                    <Search className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Visual Search</span>
                  </li>
                </ul>

                <div className="mt-8 border border-white/[0.12] bg-[#0B0B0B] p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#858585]">
                    ACTIVE COLLECTION
                  </p>
                  <p className="mt-1.5 text-xs font-medium text-[#F4F4F4]">
                    {activeCollection.name}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#D6D6D6]">
                    {activeCollection.count} IMAGES INDEXED
                  </p>
                </div>
              </aside>

              {/* Main Workspace Area */}
              <div className="grid gap-6 p-5 sm:p-7 lg:col-span-9 lg:grid-cols-12">
                {/* Left: Bulk Upload & Collection Grid */}
                <div className="flex flex-col gap-5 lg:col-span-7">
                  <div className="flex items-center justify-between border border-dashed border-white/25 bg-[#151515] p-4">
                    <div className="flex items-center gap-3">
                      <Upload className="h-4 w-4 text-[#D6D6D6]" aria-hidden="true" />
                      <div>
                        <p className="text-xs font-medium text-[#F4F4F4]">
                          Bulk Image Upload Area
                        </p>
                        <p className="text-[11px] text-[#858585]">
                          Drop multiple images to index locally in browser storage
                        </p>
                      </div>
                    </div>
                    <span className="border border-white/15 bg-[#0B0B0B] px-2.5 py-1 font-mono text-[10px] text-[#D6D6D6]">
                      READY
                    </span>
                  </div>

                  <div>
                    <div className="mb-3 flex items-center justify-between text-xs">
                      <span className="font-medium text-[#F4F4F4]">Collection Grid</span>
                      <span className="font-mono text-[11px] text-[#858585]">
                        {activeCollection.count} ITEMS
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2.5">
                      {PREVIEW_GRID_PHOTOS.map((src, i) => (
                        <div
                          key={src}
                          className="border border-white/[0.12] bg-[#151515] p-1"
                        >
                          <div className="aspect-square overflow-hidden bg-[#050505]">
                            <img
                              src={src}
                              alt=""
                              aria-hidden="true"
                              className="h-full w-full object-cover object-top grayscale contrast-125"
                            />
                          </div>
                          <p className="mt-1 truncate font-mono text-[9px] text-[#858585]">
                            IMG_04{10 + i}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right: Search Reference & Similarity Results */}
                <div className="flex flex-col gap-5 lg:col-span-5">
                  <div className="border border-white/[0.14] bg-[#050505] p-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#858585]">
                      REFERENCE SEARCH IMAGE
                    </p>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-14 w-14 shrink-0 overflow-hidden border border-white/25 bg-[#151515]">
                        <img
                          src="/50_male_passport_size_photos/20_vivek_sharma_24_unnao.jpg"
                          alt=""
                          aria-hidden="true"
                          className="h-full w-full object-cover object-top grayscale contrast-125"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-mono text-xs text-[#F4F4F4]">
                          QUERY_SUSPECT_01.JPG
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#858585]">
                          Threshold: 60% &middot; Status:{" "}
                          {activeCollection.matches.length > 0 ? "3 Matches" : "No Match"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 border border-white/[0.14] bg-[#050505] p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#858585]">
                        SIMILARITY RESULTS
                      </p>
                      <span className="font-mono text-[10px] text-[#D6D6D6]">
                        {activeCollection.matches.length > 0 ? "3.8 ms" : "2.1 ms"}
                      </span>
                    </div>

                    {activeCollection.matches.length === 0 ? (
                      <div className="border border-dashed border-white/15 bg-[#0B0B0B] px-3 py-8 text-center">
                        <p className="text-xs font-medium text-[#F4F4F4]">
                          No matching image found in your collection
                        </p>
                        <p className="mt-1 text-[11px] text-[#858585]">
                          Try adjusting the similarity threshold or selecting another dataset.
                        </p>
                      </div>
                    ) : (
                      <ul className="space-y-2.5">
                        {activeCollection.matches.map((m) => (
                          <li
                            key={m.id}
                            className="border border-white/10 bg-[#0B0B0B] p-2.5"
                          >
                            <div className="flex items-center justify-between font-mono text-[11px]">
                              <span className="text-[#F4F4F4]">{m.id}</span>
                              <span className="text-[#F4F4F4]">{m.similarity}%</span>
                            </div>
                            <div className="mt-1.5 h-1 w-full bg-[#151515]">
                              <div
                                className="h-full bg-[#D6D6D6]"
                                style={{ width: `${m.similarity}%` }}
                              />
                            </div>
                            <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[#858585]">
                              <span>{m.dims}</span>
                              <span>{m.label}</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
          </ScrollParallax>
        </RevealOnScroll>
      </div>
    </section>
  );
}
