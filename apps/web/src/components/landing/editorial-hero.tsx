"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { usePrefersReducedMotion } from "./editorial-motion";

export function EditorialHero() {
  const reducedMotion = usePrefersReducedMotion();
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = React.useState(false);

  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (reducedMotion) {
      video.pause();
      return;
    }

    if (video.paused && typeof video.play === "function") {
      const playResult = video.play() as Promise<void> | undefined;
      if (playResult && typeof playResult.catch === "function") {
        void playResult.catch(() => {
          // Gracefully fall back to poster when autoplay is blocked
        });
      }
    }
  }, [reducedMotion]);

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative flex min-h-[calc(100vh-4rem)] items-center overflow-hidden border-b border-white/[0.14] bg-[#050505]"
    >
      {/* Full-bleed background video layer */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {reducedMotion ? (
          <img
            src="/imgcinematic.png"
            alt=""
            className="h-full w-full object-cover object-[70%_center] grayscale contrast-125"
          />
        ) : (
          <video
            ref={videoRef}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            poster="/imgcinematic.png"
            onCanPlay={() => setVideoReady(true)}
            className={`animate-facelens-hero-zoom h-full w-full object-cover object-[70%_center] grayscale contrast-125 transition-opacity duration-1000 ${
              videoReady ? "opacity-100" : "opacity-85"
            }`}
          >
            <source src="/scene_video.mp4" type="video/mp4" />
          </video>
        )}
      </div>

      {/* Dark gradient overlay above video (85-95% left, 60-75% center, 30-50% right) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            "linear-gradient(90deg, rgba(5,5,5,0.94) 0%, rgba(5,5,5,0.86) 34%, rgba(5,5,5,0.68) 60%, rgba(5,5,5,0.38) 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-[#050505] via-transparent to-[#050505]/50"
      />

      {/* Subtle architectural grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2] opacity-15"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
        }}
      />

      {/* Content layer above video and overlay */}
      <div className="relative z-10 mx-auto w-full max-w-[1380px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <div className="max-w-2xl">
          <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-[#858585]">
            VISUAL INTELLIGENCE PLATFORM
          </p>

          <h1
            id="hero-heading"
            className="mt-5 font-display text-[48px] font-extrabold uppercase leading-[0.94] tracking-[-0.03em] text-[#F4F4F4] sm:text-[66px] xl:text-[82px]"
          >
            <span className="block">SEE BEYOND</span>
            <span className="block text-[#D6D6D6]">THE IMAGE.</span>
          </h1>

          <p className="mt-7 max-w-xl text-base leading-[1.65] text-[#858585] sm:text-[17px]">
            Powerful visual search and image intelligence. Organize collections, discover visual
            similarities, and explore image connections through one intelligent platform.
          </p>

          <div className="mt-9 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-4">
            <Link
              href="/local-collection"
              className="group inline-flex items-center justify-center gap-2.5 bg-[#F4F4F4] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#050505] transition-all duration-200 hover:bg-[#D6D6D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F4F4]"
            >
              <span>Explore Platform</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>

            <a
              href="#how-it-works"
              className="inline-flex items-center justify-center border border-white/[0.14] bg-[#0B0B0B]/85 px-6 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-[#F4F4F4] backdrop-blur-sm transition-colors duration-200 hover:border-white/35 hover:bg-[#151515] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F4F4]"
            >
              Discover How It Works
            </a>
          </div>

          <div className="mt-12 grid grid-cols-3 gap-4 border-t border-white/[0.14] pt-6 text-[11px] uppercase tracking-[0.14em] text-[#858585]">
            <div>
              <p className="text-[#F4F4F4]">DATASET SCOPE</p>
              <p className="mt-1">User-Provided Only</p>
            </div>
            <div>
              <p className="text-[#F4F4F4]">STORAGE</p>
              <p className="mt-1">Local Browser Vault</p>
            </div>
            <div>
              <p className="text-[#F4F4F4]">ANALYSIS</p>
              <p className="mt-1">Visual Similarity</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
