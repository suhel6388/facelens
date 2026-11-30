"use client";

import * as React from "react";
import { usePrefersReducedMotion } from "./editorial-motion";

const HEADLINE_WORDS = "Images hold information. We make visual discovery simpler.".split(" ");

export function EditorialManifesto() {
  const sectionRef = React.useRef<HTMLElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [fillProgress, setFillProgress] = React.useState(0);

  React.useEffect(() => {
    if (reducedMotion) {
      setFillProgress(1);
      return;
    }

    const section = sectionRef.current;
    if (!section) return;

    let rafId = 0;
    const updateProgress = () => {
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      // Start filling as section enters lower-middle viewport, finish by upper-middle
      const start = vh * 0.82;
      const end = vh * 0.22;
      const raw = (start - rect.top) / Math.max(1, start - end);
      setFillProgress(Math.min(1, Math.max(0, raw)));
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateProgress);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    updateProgress();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [reducedMotion]);

  return (
    <section
      id="platform"
      ref={sectionRef}
      aria-labelledby="manifesto-heading"
      className="border-b border-white/[0.14] bg-[#050505] py-24 sm:py-32 lg:py-40"
    >
      <div className="mx-auto max-w-[1040px] px-5 text-center sm:px-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#858585]">
          PLATFORM MANIFESTO
        </p>

        <h2
          id="manifesto-heading"
          className="mt-8 font-display text-[32px] font-bold leading-[1.12] tracking-[-0.02em] sm:text-[48px] lg:text-[62px]"
        >
          {HEADLINE_WORDS.map((word, index) => {
            const threshold = index / HEADLINE_WORDS.length;
            const active = reducedMotion || fillProgress >= threshold;
            return (
              <React.Fragment key={`${word}-${index}`}>
                <span
                  className="inline-block transition-colors duration-300"
                  style={{ color: active ? "#F4F4F4" : "#6F6F6F" }}
                >
                  {word}
                </span>
                {index === 2 ? <br className="hidden sm:inline" /> : null}{" "}
              </React.Fragment>
            );
          })}
        </h2>

        <p className="mx-auto mt-8 max-w-2xl text-base leading-[1.7] text-[#858585] sm:text-lg">
          FaceLens transforms scattered image collections into searchable visual datasets, helping
          authorized researchers explore similarities with precision and clarity.
        </p>
      </div>
    </section>
  );
}
