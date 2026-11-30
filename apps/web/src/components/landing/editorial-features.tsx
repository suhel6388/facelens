"use client";

import * as React from "react";
import { RevealOnScroll } from "./editorial-motion";

export function EditorialFeatures() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="border-b border-white/[0.14] bg-[#050505] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-6 border-b border-white/[0.14] pb-10 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#858585]">
              CORE CAPABILITIES
            </p>
            <h2
              id="features-heading"
              className="mt-3 font-display text-3xl font-bold uppercase tracking-[-0.02em] text-[#F4F4F4] sm:text-5xl"
            >
              PRECISION VISUAL ARCHITECTURE
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#858585]">
            Built for structured visual research across user-provided datasets—combining perceptual
            indexing with browser-resident collection control.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {/* Feature 01 */}
          <RevealOnScroll delayMs={0}>
            <article className="group flex h-full flex-col justify-between border border-white/[0.14] bg-[#0B0B0B] p-6 transition-transform duration-300 hover:-translate-y-1 hover:border-white/30 sm:p-8">
              <div>
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.2em] text-[#858585]">
                  <span>FEATURE 01</span>
                  <span className="text-[#D6D6D6]">BULK INGESTION</span>
                </div>
                <h3 className="mt-4 font-display text-2xl font-bold text-[#F4F4F4]">
                  Bulk Image Collections
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#858585]">
                  Upload and organize multiple images into a searchable collection.
                </p>
              </div>

              {/* Visual: Monochrome thumbnail grid + collection counter */}
              <div className="mt-8 border border-white/[0.12] bg-[#151515] p-4">
                <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#858585]">
                  <span>ARCHIVE_04 // INDEXED</span>
                  <span className="border border-white/20 bg-[#0B0B0B] px-2 py-0.5 text-[#F4F4F4]">
                    48 IMAGES
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    "object-center",
                    "object-top scale-110",
                    "object-bottom scale-125",
                    "object-left scale-110",
                    "object-right scale-125",
                    "object-center scale-150",
                    "object-top",
                    "object-center brightness-75",
                  ].map((cls, idx) => (
                    <div
                      key={idx}
                      className="aspect-square overflow-hidden border border-white/10 bg-[#050505]"
                    >
                      <img
                        src="/imgcinematic.png"
                        alt=""
                        aria-hidden="true"
                        className={`h-full w-full object-cover grayscale contrast-125 transition-transform duration-500 group-hover:scale-105 ${cls}`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </article>
          </RevealOnScroll>

          {/* Feature 02 */}
          <RevealOnScroll delayMs={80}>
            <article className="group flex h-full flex-col justify-between border border-white/[0.14] bg-[#0B0B0B] p-6 transition-transform duration-300 hover:-translate-y-1 hover:border-white/30 sm:p-8">
              <div>
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.2em] text-[#858585]">
                  <span>FEATURE 02</span>
                  <span className="text-[#D6D6D6]">SIMILARITY ENGINE</span>
                </div>
                <h3 className="mt-4 font-display text-2xl font-bold text-[#F4F4F4]">
                  Visual Similarity Search
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#858585]">
                  Search an uploaded image against your selected collection and discover visually
                  similar results.
                </p>
              </div>

              {/* Visual: Source image on left connected to candidates on right */}
              <div className="mt-8 border border-white/[0.12] bg-[#151515] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-24 shrink-0 border border-white/30 bg-[#050505] p-1.5">
                    <div className="aspect-square overflow-hidden">
                      <img
                        src="/imgcinematic.png"
                        alt=""
                        aria-hidden="true"
                        className="h-full w-full object-cover grayscale contrast-125"
                      />
                    </div>
                    <p className="mt-1 font-mono text-[9px] uppercase tracking-wider text-[#F4F4F4]">
                      QUERY_REF
                    </p>
                  </div>

                  {/* Connecting vectors */}
                  <div className="flex flex-1 flex-col gap-3 px-1" aria-hidden="true">
                    <div className="h-px w-full bg-gradient-to-r from-white/50 to-white/20" />
                    <div className="h-px w-full bg-gradient-to-r from-white/50 to-white/15" />
                    <div className="h-px w-full bg-gradient-to-r from-white/50 to-white/10" />
                  </div>

                  <div className="flex flex-col gap-2">
                    {[
                      { id: "CAND-01", score: "0.94" },
                      { id: "CAND-02", score: "0.86" },
                      { id: "CAND-03", score: "0.78" },
                    ].map((cand) => (
                      <div
                        key={cand.id}
                        className="flex items-center gap-2.5 border border-white/15 bg-[#0B0B0B] px-2.5 py-1.5"
                      >
                        <div className="h-7 w-7 overflow-hidden bg-[#050505]">
                          <img
                            src="/imgcinematic.png"
                            alt=""
                            aria-hidden="true"
                            className="h-full w-full scale-125 object-cover grayscale"
                          />
                        </div>
                        <div className="font-mono text-[10px]">
                          <p className="text-[#F4F4F4]">{cand.id}</p>
                          <p className="text-[#858585]">{cand.score} SIM</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          </RevealOnScroll>

          {/* Feature 03 */}
          <RevealOnScroll delayMs={120}>
            <article className="group flex h-full flex-col justify-between border border-white/[0.14] bg-[#0B0B0B] p-6 transition-transform duration-300 hover:-translate-y-1 hover:border-white/30 sm:p-8">
              <div>
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.2em] text-[#858585]">
                  <span>FEATURE 03</span>
                  <span className="text-[#D6D6D6]">CONFIDENCE METRICS</span>
                </div>
                <h3 className="mt-4 font-display text-2xl font-bold text-[#F4F4F4]">
                  Match Analysis
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#858585]">
                  Explore similarity scores and visual comparison details to understand how closely
                  images match.
                </p>
              </div>

              {/* Visual: Comparison interface with percentage indicators */}
              <div className="mt-8 border border-white/[0.12] bg-[#151515] p-4">
                <div className="space-y-3">
                  {[
                    { label: "Perceptual dHash Alignment", pct: 92 },
                    { label: "Spatial Embedding Cosine", pct: 88 },
                    { label: "Combined Similarity Estimate", pct: 90 },
                  ].map((metric) => (
                    <div key={metric.label}>
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="text-[#D6D6D6]">{metric.label}</span>
                        <span className="text-[#F4F4F4]">{metric.pct}%</span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full bg-[#050505]">
                        <div
                          className="h-full bg-[#D6D6D6] transition-all duration-500"
                          style={{ width: `${metric.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[#858585]">
                  NOTE: SIMILARITY ESTIMATES FOR HUMAN REVIEW — NOT IDENTITY VERIFICATION
                </p>
              </div>
            </article>
          </RevealOnScroll>

          {/* Feature 04 */}
          <RevealOnScroll delayMs={160}>
            <article className="group flex h-full flex-col justify-between border border-white/[0.14] bg-[#0B0B0B] p-6 transition-transform duration-300 hover:-translate-y-1 hover:border-white/30 sm:p-8">
              <div>
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.2em] text-[#858585]">
                  <span>FEATURE 04</span>
                  <span className="text-[#D6D6D6]">CLIENT-SIDE VAULT</span>
                </div>
                <h3 className="mt-4 font-display text-2xl font-bold text-[#F4F4F4]">
                  Privacy-First Storage
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#858585]">
                  Keep collection images in browser local storage rather than uploading them to a
                  central database.
                </p>
              </div>

              {/* Visual: Minimal browser storage illustration */}
              <div className="mt-8 border border-white/[0.12] bg-[#151515] p-4">
                <div className="border border-white/15 bg-[#050505]">
                  <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-white/30" />
                      <span className="h-2 w-2 rounded-full bg-white/20" />
                      <span className="h-2 w-2 rounded-full bg-white/10" />
                    </div>
                    <span className="font-mono text-[10px] text-[#858585]">
                      browser://indexeddb/local-vault
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 p-3 font-mono text-[10px]">
                    <div className="border border-white/10 bg-[#0B0B0B] p-2.5">
                      <p className="text-[#858585]">IMAGE BLOBS</p>
                      <p className="mt-1 text-[#F4F4F4]">LOCAL BROWSER</p>
                    </div>
                    <div className="border border-white/10 bg-[#0B0B0B] p-2.5">
                      <p className="text-[#858585]">EXTERNAL UPLOAD</p>
                      <p className="mt-1 text-[#F4F4F4]">NONE REQUIRED</p>
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-[11px] text-[#858585]">
                  Data remains in your browser session storage until cleared or removed by browser
                  eviction policies.
                </p>
              </div>
            </article>
          </RevealOnScroll>
        </div>
      </div>
    </section>
  );
}
