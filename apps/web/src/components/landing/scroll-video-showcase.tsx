"use client";

import * as React from "react";
import { useElementScrollProgress, usePrefersReducedMotion } from "./editorial-motion";

export function ScrollVideoShowcase() {
  const sectionRef = React.useRef<HTMLElement>(null);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const progress = useElementScrollProgress(sectionRef);

  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (reducedMotion) {
      video.pause();
      return;
    }

    // Ensure autoplay starts smoothly in browsers that require a play() call
    const attemptPlay = () => {
      if (video.paused && typeof video.play === "function") {
        const playResult = video.play() as Promise<void> | undefined;
        if (playResult && typeof playResult.catch === "function") {
          void playResult.catch(() => {
            // Ignore autoplay restriction errors in headless/test environments
          });
        }
      }
    };

    attemptPlay();
  }, [reducedMotion]);

  // Smooth scroll-linked scale & vertical parallax while video autoplays
  const scale = reducedMotion ? 1 : 0.94 + Math.min(1, progress * 1.8) * 0.06;
  const translateY = reducedMotion ? 0 : (progress - 0.5) * -28;

  return (
    <section
      ref={sectionRef}
      aria-label="Optical intelligence sequence"
      className="relative overflow-hidden border-b border-white/[0.14] bg-[#050505] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#858585]">
            OPTICAL SEQUENCE // {reducedMotion ? "STATIC FRAME" : "LIVE MOTION"}
          </p>
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#D6D6D6]">
            FACELENS ENGINE // VISUAL STREAM
          </span>
        </div>

        <div
          className="relative aspect-video w-full overflow-hidden border border-white/[0.14] bg-[#0B0B0B] transition-transform duration-75"
          style={{
            transform: reducedMotion
              ? undefined
              : `translate3d(0, ${translateY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`,
            willChange: reducedMotion ? undefined : "transform",
          }}
        >
          <video
            ref={videoRef}
            src="/scene_video.mp4"
            poster="/imgcinematic.png"
            autoPlay={!reducedMotion}
            muted
            playsInline
            loop
            preload="auto"
            className="h-full w-full object-cover grayscale contrast-110"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505]/75 via-transparent to-[#050505]/30"
          />

          <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D6D6D6]">
                COLLECTION INDEXING &amp; SIMILARITY MAPPING
              </p>
              <p className="mt-1 text-xs text-[#858585]">
                Continuous visual feature extraction across user-provided datasets.
              </p>
            </div>
            <div className="hidden h-px w-36 bg-white/20 sm:block">
              <div
                className="h-full bg-[#F4F4F4]"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
