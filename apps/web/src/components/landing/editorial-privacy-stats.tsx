"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { RevealOnScroll, ScrollParallax } from "./editorial-motion";

const TRUST_CARDS = [
  {
    value: "01",
    label: "Visual Collection Management",
    detail: "Organize, filter, preview, and deduplicate user-provided image datasets.",
  },
  {
    value: "02",
    label: "Similarity-Based Discovery",
    detail: "Perceptual hashes and compact visual embeddings rank candidate matches for review.",
  },
  {
    value: "100%",
    label: "Browser-Based Collection Storage",
    detail: "Local Vault collections reside in browser IndexedDB without central database upload.",
  },
] as const;

export function EditorialPrivacyAndTrust() {
  return (
    <>
      {/* Section 8: Privacy */}
      <section
        id="privacy"
        aria-labelledby="privacy-heading"
        className="border-b border-white/[0.14] bg-[#0B0B0B] py-20 sm:py-28"
      >
        <div className="mx-auto grid max-w-[1380px] gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:items-center lg:px-12">
          <RevealOnScroll className="lg:col-span-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#858585]">
              LOCAL ARCHITECTURE &amp; CONTROL
            </p>
            <h2
              id="privacy-heading"
              className="mt-4 font-display text-4xl font-bold leading-[1.02] tracking-[-0.02em] text-[#F4F4F4] sm:text-5xl lg:text-6xl"
            >
              Your collections.
              <br />
              <span className="text-[#D6D6D6]">Your control.</span>
            </h2>

            <ul className="mt-8 space-y-4 border-t border-white/[0.14] pt-6 text-sm leading-relaxed text-[#858585]">
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#F4F4F4]" aria-hidden="true" />
                <span>Images are stored in browser local storage (IndexedDB).</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#F4F4F4]" aria-hidden="true" />
                <span>Collections are managed locally in the browser.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#F4F4F4]" aria-hidden="true" />
                <span>Users control which collections they create and search.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#F4F4F4]" aria-hidden="true" />
                <span>Users can remove their locally stored collections at any time.</span>
              </li>
            </ul>
          </RevealOnScroll>

          <RevealOnScroll delayMs={100} className="lg:col-span-6">
            <ScrollParallax speedY={-22}>
              {/* Subtle technical illustration of a browser window and local storage */}
              <div className="border border-white/[0.14] bg-[#050505] p-5 sm:p-7">
                <div className="flex items-center justify-between border-b border-white/[0.14] pb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 border border-white/30" />
                    <span className="h-2.5 w-2.5 border border-white/20" />
                    <span className="h-2.5 w-2.5 border border-white/10" />
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#858585]">
                    CLIENT SANDBOX // INDEXEDDB
                  </span>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="border border-white/15 bg-[#0B0B0B] p-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#858585]">
                      STORE 01 // RECORDS
                    </p>
                    <p className="mt-2 font-mono text-xs text-[#F4F4F4]">
                      SHA-256 + dHash + 64D Vector
                    </p>
                    <div className="mt-4 h-1 w-full bg-[#151515]">
                      <div className="h-full w-3/4 bg-[#D6D6D6]" />
                    </div>
                  </div>

                  <div className="border border-white/15 bg-[#0B0B0B] p-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#858585]">
                      STORE 02 // BLOBS
                    </p>
                    <p className="mt-2 font-mono text-xs text-[#F4F4F4]">
                      Originals + 320px Thumbnails
                    </p>
                    <div className="mt-4 h-1 w-full bg-[#151515]">
                      <div className="h-full w-1/2 bg-[#858585]" />
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border border-dashed border-white/15 bg-[#0B0B0B] px-4 py-3 font-mono text-[11px]">
                  <span className="text-[#858585]">CENTRAL DATABASE UPLOAD</span>
                  <span className="text-[#F4F4F4]">DISABLED IN LOCAL VAULT</span>
                </div>
              </div>
            </ScrollParallax>
          </RevealOnScroll>
        </div>
      </section>

      {/* Section 9: Statistics / Trust Section */}
      <section
        aria-label="Platform capabilities summary"
        className="border-b border-white/[0.14] bg-[#050505] py-20 sm:py-24"
      >
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <div className="grid border border-white/[0.14] bg-[#0B0B0B] md:grid-cols-3">
            {TRUST_CARDS.map((card, idx) => (
              <div
                key={card.value}
                className={`group p-7 transition-colors duration-200 hover:bg-[#151515] sm:p-10 ${
                  idx < TRUST_CARDS.length - 1
                    ? "border-b border-white/[0.14] md:border-b-0 md:border-r"
                    : ""
                }`}
              >
                <p className="font-display text-5xl font-extrabold tracking-tight text-[#F4F4F4] transition-transform duration-300 group-hover:translate-x-1 sm:text-6xl">
                  {card.value}
                </p>
                <h3 className="mt-5 font-display text-lg font-bold text-[#F4F4F4]">
                  {card.label}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#858585]">{card.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 10: Final CTA */}
      <section
        aria-labelledby="final-cta-heading"
        className="border-b border-white/[0.14] bg-[#050505] py-24 text-center sm:py-32"
      >
        <div className="mx-auto max-w-[960px] px-5 sm:px-8">
          <RevealOnScroll>
            <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#858585]">
              READY FOR VISUAL DISCOVERY
            </p>
            <h2
              id="final-cta-heading"
              className="mt-5 font-display text-[40px] font-extrabold uppercase leading-[0.95] tracking-[-0.03em] text-[#F4F4F4] sm:text-[62px] lg:text-[74px]"
            >
              LOOK CLOSER.
              <br />
              <span className="text-[#D6D6D6]">DISCOVER MORE.</span>
            </h2>
            <p className="mx-auto mt-6 max-w-lg text-base text-[#858585]">
              Start exploring your image collections with FaceLens.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              <Link
                href="/local-collection"
                className="group inline-flex items-center justify-center gap-2 bg-[#F4F4F4] px-7 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#050505] transition-colors hover:bg-[#D6D6D6]"
              >
                <span>Get Started</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center justify-center border border-white/[0.14] bg-[#0B0B0B] px-7 py-4 text-xs font-medium uppercase tracking-[0.16em] text-[#F4F4F4] transition-colors hover:border-white/35 hover:bg-[#151515]"
              >
                Explore Features
              </a>
            </div>
          </RevealOnScroll>
        </div>
      </section>
    </>
  );
}
