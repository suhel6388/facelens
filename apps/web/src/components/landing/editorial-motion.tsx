"use client";

import * as React from "react";

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

/**
 * Tracks a normalized 0..1 progress as `ref` enters from the bottom of the viewport
 * through to leaving the top.
 */
export function useElementScrollProgress(ref: React.RefObject<HTMLElement | null>): number {
  const reducedMotion = usePrefersReducedMotion();
  const [progress, setProgress] = React.useState(0);

  React.useEffect(() => {
    if (reducedMotion) {
      setProgress(0.5);
      return;
    }

    let rafId = 0;
    const update = () => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const total = vh + rect.height;
      const raw = total > 0 ? (vh - rect.top) / total : 0;
      setProgress(Math.min(1, Math.max(0, raw)));
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    update();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [ref, reducedMotion]);

  return progress;
}

export interface RevealOnScrollProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  yOffset?: number;
}

export function RevealOnScroll({
  children,
  className,
  delayMs = 0,
  yOffset = 28,
}: RevealOnScrollProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  React.useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion || typeof IntersectionObserver === "undefined") {
      if (el) el.style.opacity = "1";
      return;
    }

    el.style.opacity = "0";
    let animated = false;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !animated) {
            animated = true;
            if (typeof el.animate === "function") {
              el.animate(
                [
                  { opacity: 0, transform: `translateY(${yOffset}px)` },
                  { opacity: 1, transform: "translateY(0)" },
                ],
                {
                  duration: 750,
                  delay: delayMs,
                  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                  fill: "forwards",
                },
              );
            } else {
              el.style.opacity = "1";
            }
            observer.disconnect();
          }
        }
      },
      { threshold: 0.12 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [delayMs, yOffset, reducedMotion]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

export interface ScrollParallaxProps {
  children: React.ReactNode;
  className?: string;
  speedY?: number;
  scaleRange?: [number, number];
}

export function ScrollParallax({
  children,
  className,
  speedY = 24,
  scaleRange,
}: ScrollParallaxProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const progress = useElementScrollProgress(ref);

  const centered = progress - 0.5; // -0.5 to 0.5
  const translateY = reducedMotion ? 0 : centered * speedY;
  const scale =
    reducedMotion || !scaleRange
      ? 1
      : scaleRange[0] + (scaleRange[1] - scaleRange[0]) * Math.min(1, progress * 1.6);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        transform: reducedMotion
          ? undefined
          : `translate3d(0, ${translateY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`,
        willChange: reducedMotion ? undefined : "transform",
      }}
    >
      {children}
    </div>
  );
}
