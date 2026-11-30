"use client";

import * as React from "react";
import {
  RevealOnScroll,
  ScrollParallax,
  useElementScrollProgress,
  usePrefersReducedMotion,
} from "./editorial-motion";

const STEPS = [
  {
    num: "01",
    title: "CREATE COLLECTION",
    description: "Upload multiple images and organize your visual dataset.",
    meta: "DRAG & DROP // SHA-256 DEDUP",
  },
  {
    num: "02",
    title: "UPLOAD SEARCH IMAGE",
    description: "Choose a reference image to search within your selected collection.",
    meta: "PERCEPTUAL HASH + 64D VECTOR",
  },
  {
    num: "03",
    title: "EXPLORE MATCHES",
    description:
      "View similarity-ranked results, compare images, and explore available matching information.",
    meta: "SIDE-BY-SIDE VISUAL REVIEW",
  },
] as const;

export function EditorialHowItWorks() {
  const sectionRef = React.useRef<HTMLElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const progress = useElementScrollProgress(sectionRef);
  const lineScale = reducedMotion ? 1 : Math.min(1, Math.max(0.1, progress * 1.5));

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="border-b border-white/[0.14] bg-[#0B0B0B] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#858585]">
            WORKFLOW ARCHITECTURE
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-3 font-display text-3xl font-bold uppercase tracking-[-0.02em] text-[#F4F4F4] sm:text-5xl"
          >
            HOW IT WORKS
          </h2>
        </div>

        <div className="relative mt-14 grid gap-8 md:grid-cols-3 md:gap-6">
          {/* Scroll-animated connecting horizontal line on desktop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 right-0 top-9 hidden h-px origin-left bg-white/30 transition-transform duration-75 md:block"
            style={{ transform: `scaleX(${lineScale.toFixed(3)})` }}
          />

          {STEPS.map((step, idx) => (
            <RevealOnScroll key={step.num} delayMs={idx * 90}>
              <ScrollParallax speedY={(idx - 1) * 14}>
                <div className="relative flex h-full flex-col justify-between border border-white/[0.14] bg-[#050505] p-6 sm:p-8">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-12 w-12 items-center justify-center border border-white/25 bg-[#0B0B0B] font-display text-xl font-bold text-[#F4F4F4]">
                        {step.num}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#858585]">
                        STEP {step.num}
                      </span>
                    </div>

                    <h3 className="mt-7 font-display text-lg font-bold tracking-[0.06em] text-[#F4F4F4]">
                      {step.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#858585]">{step.description}</p>
                  </div>

                  <p className="mt-8 border-t border-white/[0.1] pt-4 font-mono text-[10px] uppercase tracking-[0.18em] text-[#D6D6D6]">
                    {step.meta}
                  </p>
                </div>
              </ScrollParallax>
            </RevealOnScroll>
          ))}
        </div>
      </div>
    </section>
  );
}
