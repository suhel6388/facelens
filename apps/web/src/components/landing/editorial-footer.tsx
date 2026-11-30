import Link from "next/link";
import { FaceLensGeometricLogo } from "./editorial-navbar";

export function EditorialFooter() {
  return (
    <footer className="bg-[#050505] py-14 text-[#858585]">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link href="/" className="inline-block">
              <FaceLensGeometricLogo />
            </Link>
            <p className="mt-4 max-w-sm text-xs leading-relaxed text-[#858585]">
              FaceLens is a visual intelligence platform for organizing user-provided image
              collections and exploring visual similarity. Similarity estimates assist human review
              and do not establish identity.
            </p>
          </div>

          <div className="md:col-span-2">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#F4F4F4]">
              Platform
            </h2>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li>
                <Link href="/local-collection" className="transition-colors hover:text-[#F4F4F4]">
                  Local Vault
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="transition-colors hover:text-[#F4F4F4]">
                  Workspace
                </Link>
              </li>
              <li>
                <a href="#features" className="transition-colors hover:text-[#F4F4F4]">
                  Features
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="transition-colors hover:text-[#F4F4F4]">
                  How It Works
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#F4F4F4]">
              Resources
            </h2>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li>
                <Link href="/privacy" className="transition-colors hover:text-[#F4F4F4]">
                  Privacy
                </Link>
              </li>
              <li>
                <Link href="/faq" className="transition-colors hover:text-[#F4F4F4]">
                  Documentation
                </Link>
              </li>
              <li>
                <Link href="/terms" className="transition-colors hover:text-[#F4F4F4]">
                  Terms
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition-colors hover:text-[#F4F4F4]">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#F4F4F4]">
              Tagline
            </h2>
            <p className="mt-4 font-display text-sm font-semibold uppercase tracking-[0.14em] text-[#D6D6D6]">
              See Beyond the Image.
            </p>
            <p className="mt-2 text-xs text-[#858585]">
              Visual similarity research across authorized, user-provided collections.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-white/[0.14] pt-6 font-mono text-[11px] uppercase tracking-[0.12em] sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} FACELENS. ALL RIGHTS RESERVED.</p>
          <p>VISUAL SIMILARITY TOOL — NOT IDENTITY VERIFICATION</p>
        </div>
      </div>
    </footer>
  );
}
