"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { usePrefersReducedMotion } from "./editorial-motion";

export function EditorialHero() {
  const reducedMotion = usePrefersReducedMotion();
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [parallaxY, setParallaxY] = React.useState(0);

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
          // Ignore autoplay restriction errors in headless/test environments
        });
      }
    }
  }, [reducedMotion]);

  React.useEffect(() => {
    if (reducedMotion) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setParallaxY(Math.min(40, window.scrollY * 0.08));
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [reducedMotion]);

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative flex min-h-[calc(100vh-4rem)] items-center overflow-hidden border-b border-white/[0.14] bg-[#050505]"
    >
      {/* Full-cover landscape background image behind the hero text */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src="/imgcinematic.png"
          alt=""
          className="h-full w-full object-cover object-center grayscale contrast-125 opacity-40"
          style={{
            transform: reducedMotion ? undefined : `scale(1.06) translateY(${parallaxY * 0.3}px)`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050505]/95 via-[#050505]/80 to-[#050505]/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-[#050505]/60" />
      </div>

      {/* Subtle architectural grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
        }}
      />

      <div className="relative mx-auto grid max-w-[1380px] gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-12 lg:items-center lg:gap-10 lg:px-12 lg:py-24">
        {/* Left Editorial Column */}
        <div className="lg:col-span-6">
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
              className="inline-flex items-center justify-center border border-white/[0.14] bg-[#0B0B0B] px-6 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-[#F4F4F4] transition-colors duration-200 hover:border-white/35 hover:bg-[#151515] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F4F4]"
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

        {/* Right Cinematic Monochrome Visual */}
        <div className="relative lg:col-span-6">
          <div className="relative mx-auto aspect-[4/5] max-w-[520px] overflow-hidden border border-white/[0.14] bg-[#0B0B0B]">
            <video
              ref={videoRef}
              src="/scene_video.mp4"
              poster="/imgcinematic.png"
              aria-label="Monochrome visual intelligence sequence with geometric analysis overlay"
              autoPlay={!reducedMotion}
              muted
              playsInline
              loop
              preload="auto"
              className="h-full w-full object-cover object-center grayscale contrast-125 brightness-90"
              style={{
                transform: reducedMotion ? undefined : `scale(1.04) translateY(${parallaxY * 0.25}px)`,
              }}
            />

            {/* Vignette overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-[#050505]/40"
            />

            {/* Scanning line */}
            <div
              aria-hidden="true"
              className="animate-facelens-scan pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-transparent via-white/15 to-transparent"
            />

            {/* Abstract facial landmark + scanning ring SVG overlay */}
            <svg
              aria-hidden="true"
              viewBox="0 0 400 500"
              className="pointer-events-none absolute inset-0 h-full w-full"
              fill="none"
            >
              <circle
                cx="200"
                cy="215"
                r="138"
                stroke="#F4F4F4"
                strokeOpacity="0.16"
                strokeDasharray="4 6"
                className="animate-facelens-ring origin-center"
                style={{
                  transform: reducedMotion ? undefined : `rotate(${parallaxY * 1.4}deg)`,
                  transformOrigin: "200px 215px",
                }}
              />
              <circle cx="200" cy="215" r="96" stroke="#F4F4F4" strokeOpacity="0.22" />

              {/* Geometric landmark triangulation */}
              <polygon
                points="162,190 238,190 200,252"
                stroke="#F4F4F4"
                strokeOpacity="0.4"
                strokeWidth="0.9"
              />
              <polygon
                points="152,182 200,152 248,182 232,265 200,295 168,265"
                stroke="#D6D6D6"
                strokeOpacity="0.28"
                strokeWidth="0.8"
              />
              <line x1="120" y1="215" x2="280" y2="215" stroke="#F4F4F4" strokeOpacity="0.15" />
              <line x1="200" y1="115" x2="200" y2="320" stroke="#F4F4F4" strokeOpacity="0.15" />

              {[
                [162, 190],
                [238, 190],
                [200, 224],
                [200, 252],
                [168, 265],
                [232, 265],
                [200, 152],
              ].map(([cx, cy], idx) => (
                <circle key={idx} cx={cx} cy={cy} r="2.5" fill="#F4F4F4" fillOpacity="0.85" />
              ))}
            </svg>

            {/* Technical top-left annotation */}
            <div className="absolute left-4 top-4 border border-white/[0.14] bg-[#050505]/85 px-3 py-1.5 backdrop-blur-sm">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D6D6D6]">
                FRAME // 01-A &middot; 64D VECTOR
              </p>
            </div>

            {/* Floating thumbnail 1 (top-right) */}
            <div
              className="absolute right-4 top-12 hidden w-28 border border-white/[0.18] bg-[#0B0B0B]/90 p-1.5 backdrop-blur-sm sm:block"
              style={{
                transform: reducedMotion ? undefined : `translateY(${-parallaxY * 0.45}px)`,
              }}
            >
              <div className="aspect-square overflow-hidden bg-[#151515]">
                <img
                  src="/imgcinematic.png"
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full scale-125 object-cover grayscale contrast-150"
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[#D6D6D6]">
                <span>REF-04</span>
                <span>0.94 SIM</span>
              </div>
            </div>

            {/* Floating thumbnail 2 (bottom-left) */}
            <div
              className="absolute bottom-14 left-4 hidden w-32 border border-white/[0.18] bg-[#0B0B0B]/90 p-1.5 backdrop-blur-sm sm:block"
              style={{
                transform: reducedMotion ? undefined : `translateY(${parallaxY * 0.35}px)`,
              }}
            >
              <div className="flex items-center gap-2">
                <div className="h-10 w-10 shrink-0 overflow-hidden bg-[#151515]">
                  <img
                    src="/imgcinematic.png"
                    alt=""
                    aria-hidden="true"
                    className="h-full w-full scale-150 object-cover grayscale contrast-125"
                  />
                </div>
                <div className="min-w-0 font-mono text-[10px]">
                  <p className="truncate text-[#F4F4F4]">CLUSTER_09</p>
                  <p className="text-[#858585]">0.87 SIM</p>
                </div>
              </div>
            </div>

            {/* Bottom technical status bar */}
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between border-t border-white/[0.14] bg-[#050505]/90 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#858585]">
              <span>DHASH // AHASH // EMBEDDING</span>
              <span className="text-[#F4F4F4]">LOCAL INDEX READY</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
