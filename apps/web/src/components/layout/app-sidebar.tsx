"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CreditCard,
  FolderLock,
  HardDrive,
  History,
  LayoutDashboard,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCircle,
  X,
} from "lucide-react";
import { BrandLogo, cn } from "@app/ui";

export interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const APP_NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/search/new", label: "New Search", icon: Search },
  { href: "/ai", label: "AI Analysis", icon: Sparkles },
  { href: "/collections", label: "Collections", icon: FolderLock },
  { href: "/local-collection", label: "Local Vault", icon: HardDrive },
  { href: "/history", label: "Search History", icon: History },
  { href: "/billing", label: "Billing", icon: CreditCard },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/profile", label: "Profile", icon: UserCircle },
  { href: "/admin", label: "Admin", icon: ShieldCheck },
];

export interface AppSidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function AppSidebar({ mobileOpen, onCloseMobile }: AppSidebarProps) {
  const pathname = usePathname();

  const navContent = (
    <div className="flex h-full flex-col justify-between px-3 py-5">
      <div>
        <div className="flex items-center justify-between px-3 pb-6">
          <Link
            href="/"
            className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
          >
            <BrandLogo />
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="rounded-md p-1 text-muted hover:bg-elevated hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Application navigation" className="flex flex-col gap-1">
          {APP_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center gap-3 rounded-[8px] px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F4F4]",
                  active
                    ? "bg-[#191919] text-[#F4F4F4]"
                    : "text-[#929292] hover:bg-[#111111] hover:text-[#F4F4F4]",
                )}
              >
                <Icon
                  className={cn("h-4 w-4 shrink-0", active ? "text-[#F4F4F4]" : "text-[#666666]")}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="rounded-[10px] border border-white/[0.12] bg-[#0B0B0B] p-3.5 text-xs text-[#929292]">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#F4F4F4]">
          Private Collections Only
        </p>
        <p className="mt-1.5 leading-relaxed">
          Comparisons run solely against explicitly authorized collections. Similarity scores are
          estimates.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-[248px] shrink-0 border-r border-white/[0.12] bg-[#080808] lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation drawer"
        >
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[248px] border-r border-border bg-surface">
            {navContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
