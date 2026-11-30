"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";

const NAV_ITEMS = [
  { href: "#platform", label: "Platform" },
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "/local-collection", label: "Search" },
  { href: "#privacy", label: "Privacy" },
  // { href: "/contact", label: "Contact" },
] as const;

export function FaceLensGeometricLogo() {
  return (
    <span className="inline-flex items-center gap-3">
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="1" y="1" width="26" height="26" stroke="#F4F4F4" strokeOpacity="0.28" />
        <circle cx="14" cy="14" r="8" stroke="#F4F4F4" strokeWidth="1.25" />
        <circle cx="14" cy="14" r="3" fill="#F4F4F4" />
        <path d="M14 2V6M14 22V26M2 14H6M22 14H26" stroke="#D6D6D6" strokeWidth="1.25" />
      </svg>
      <span className="font-display text-sm font-bold tracking-[0.22em] text-[#F4F4F4]">
        FACELENS
      </span>
    </span>
  );
}

export function EditorialNavbar() {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.14] bg-[#050505]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Link
          href="/"
          className="focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F4F4F4]"
        >
          <FaceLensGeometricLogo />
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-8 lg:flex">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group relative py-1 text-xs font-medium uppercase tracking-[0.14em] text-[#858585] transition-colors duration-200 hover:text-[#F4F4F4] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F4F4F4]"
            >
              <span>{item.label}</span>
              <span
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-[#F4F4F4] transition-transform duration-300 group-hover:scale-x-100"
              />
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-4 lg:flex">
          <Link
            href="//local-collection"
            className="group inline-flex items-center gap-2 border border-white/25 bg-[#F4F4F4] px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#050505] transition-all duration-200 hover:bg-[#D6D6D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F4F4]"
          >
            <span>Get Started</span>
            <ArrowUpRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="editorial-mobile-nav"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-10 w-10 items-center justify-center border border-white/[0.14] bg-[#0B0B0B] text-[#F4F4F4] transition-colors hover:bg-[#151515] lg:hidden"
        >
          {mobileOpen ? (
            <X className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Menu className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen ? (
        <div
          id="editorial-mobile-nav"
          className="border-t border-white/[0.14] bg-[#0B0B0B] px-5 py-5 lg:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-3">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="border-b border-white/[0.08] py-2 text-xs font-medium uppercase tracking-[0.14em] text-[#858585] transition-colors hover:text-[#F4F4F4]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex items-center justify-center gap-2 bg-[#F4F4F4] px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#050505]"
            >
              <span>Get Started</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
