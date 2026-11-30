"use client";

import * as React from "react";
import { RevealOnScroll, usePrefersReducedMotion } from "./editorial-motion";

const COLLECTION_THUMBNAILS = [
  "/50_male_passport_size_photos/01_aman_kumar_22_lucknow.jpg",
  "/50_male_passport_size_photos/02_rohit_singh_24_delhi.jpg",
  "/50_male_passport_size_photos/03_vikash_yadav_21_varanasi.jpg",
  "/50_male_passport_size_photos/04_saurabh_gupta_23_kanpur.jpg",
  "/50_male_passport_size_photos/05_rahul_sharma_25_patna.jpg",
  "/50_male_passport_size_photos/06_ankit_verma_22_prayagraj.jpg",
  "/50_male_passport_size_photos/07_deepak_kumar_26_gorakhpur.jpg",
  "/50_male_passport_size_photos/08_pankaj_singh_24_agra.jpg",
] as const;

const QUERY_THUMBNAIL = "/50_male_passport_size_photos/09_shubham_patel_23_jaunpur.jpg";

const CANDIDATE_RESULTS = [
  {
    id: "CAND-01",
    score: "0.96",
    src: "/50_male_passport_size_photos/09_shubham_patel_23_jaunpur.jpg",
    delay: "0ms",
  },
  {
    id: "CAND-02",
    score: "0.86",
    src: "/50_male_passport_size_photos/10_sahil_khan_21_bareilly.jpg",
    delay: "350ms",
  },
  {
    id: "CAND-03",
    score: "0.78",
    src: "/50_male_passport_size_photos/11_aditya_mishra_24_mathura.jpg",
    delay: "700ms",
  },
] as const;

const ANALYSIS_METRICS = [
  { label: "Perceptual dHash Alignment", target: 92 },
  { label: "Spatial Embedding Cosine", target: 88 },
  { label: "Combined Similarity Estimate", target: 90 },
] as const;

function MatchAnalysisCard() {
  const cardRef = React.useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [hasLoaded, setHasLoaded] = React.useState(false);
  const [values, setValues] = React.useState<number[]>(() =>
    reducedMotion ? ANALYSIS_METRICS.map((m) => m.target) : [0, 0, 0],
  );

  React.useEffect(() => {
    if (reducedMotion) {
      setHasLoaded(true);
      setValues(ANALYSIS_METRICS.map((m) => m.target));
      return;
    }

    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setHasLoaded(true);
      setValues(ANALYSIS_METRICS.map((m) => m.target));
      return;
    }

    let rafId = 0;
    let triggered = false;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !triggered) {
          triggered = true;
          setHasLoaded(true);
          const duration = 1100;
          const start = performance.now();

          const tick = (now: number) => {
            const elapsed = Math.min(1, (now - start) / duration);
            // Ease-out cubic
            const eased = 1 - Math.pow(1 - elapsed, 3);
            setValues(ANALYSIS_METRICS.map((m) => Math.round(m.target * eased)));
            if (elapsed < 1) {
              rafId = requestAnimationFrame(tick);
            }
          };

          rafId = requestAnimationFrame(tick);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(el);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [reducedMotion]);

  const complete = values.every((v, idx) => v >= ANALYSIS_METRICS[idx]!.target);

  return (
    <div ref={cardRef} className="mt-8 border border-white/[0.12] bg-[#151515] p-4">
      <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2 font-mono text-[10px] uppercase tracking-[0.16em]">
        <span className="inline-flex items-center gap-2 text-[#D6D6D6]">
          <span
            className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 ${
              complete ? "bg-[#F4F4F4]" : "bg-[#858585]"
            }`}
          />
          {complete ? "ANALYSIS COMPLETE" : "ANALYZING VECTORS..."}
        </span>
        <span className="text-[#858585]">INDEX PASS</span>
      </div>

      <div className="space-y-3">
        {ANALYSIS_METRICS.map((metric, idx) => {
          const current = values[idx] ?? 0;
          const targetWidth = hasLoaded ? metric.target : 0;
          return (
            <div key={metric.label}>
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="text-[#D6D6D6]">{metric.label}</span>
                <span className="tabular-nums text-[#F4F4F4]">{current}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden bg-[#050505]">
                <div
                  className="h-full bg-[#D6D6D6] transition-[width] duration-[1100ms] ease-out"
                  style={{ width: `${targetWidth}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[#858585]">
        NOTE: SIMILARITY ESTIMATES FOR HUMAN REVIEW — NOT IDENTITY VERIFICATION
      </p>
    </div>
  );
}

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

              {/* Visual: Distinct monochrome thumbnails + collection counter */}
              <div className="mt-8 border border-white/[0.12] bg-[#151515] p-4">
                <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#858585]">
                  <span>ARCHIVE_04 // INDEXED</span>
                  <span className="border border-white/20 bg-[#0B0B0B] px-2 py-0.5 text-[#F4F4F4]">
                    50 IMAGES
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {COLLECTION_THUMBNAILS.map((src, idx) => (
                    <div
                      key={src}
                      className="aspect-square overflow-hidden border border-white/10 bg-[#050505]"
                    >
                      <img
                        src={src}
                        alt={`Collection sample ${idx + 1}`}
                        className="h-full w-full object-cover object-top grayscale contrast-125 transition-transform duration-500 group-hover:scale-105"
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

              {/* Visual: Query image on left with animated signal pulses traveling to candidate results */}
              <div className="mt-8 border border-white/[0.12] bg-[#151515] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="relative w-24 shrink-0 border border-white/35 bg-[#050505] p-1.5">
                    <div className="aspect-square overflow-hidden">
                      <img
                        src={QUERY_THUMBNAIL}
                        alt="Reference query sample"
                        className="h-full w-full object-cover object-top grayscale contrast-125"
                      />
                    </div>
                    <p className="mt-1 font-mono text-[9px] uppercase tracking-wider text-[#F4F4F4]">
                      QUERY_REF
                    </p>
                  </div>

                  {/* Animated connecting signal lines from Query to Candidates */}
                  <div className="flex flex-1 flex-col gap-5 px-1" aria-hidden="true">
                    {CANDIDATE_RESULTS.map((cand) => (
                      <div
                        key={cand.id}
                        className="relative h-px w-full overflow-hidden bg-white/15"
                      >
                        <div
                          className="animate-facelens-signal absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#F4F4F4] to-transparent"
                          style={{ animationDelay: cand.delay }}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col gap-2">
                    {CANDIDATE_RESULTS.map((cand, idx) => (
                      <div
                        key={cand.id}
                        className={`flex items-center gap-2.5 border bg-[#0B0B0B] px-2.5 py-1.5 transition-colors duration-300 ${
                          idx === 0 ? "border-white/40" : "border-white/15"
                        }`}
                      >
                        <div className="h-7 w-7 overflow-hidden bg-[#050505]">
                          <img
                            src={cand.src}
                            alt={`Candidate result ${cand.id}`}
                            className="h-full w-full object-cover object-top grayscale contrast-125"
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

              {/* Visual: Comparison interface with one-time 0 -> target transition */}
              <MatchAnalysisCard />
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
