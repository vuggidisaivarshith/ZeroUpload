"use client";

import { useState } from "react";
import Link from "next/link";
import { FileStack, Menu, ShieldCheck, Wifi, X } from "lucide-react";
import { siteConfig } from "@/config/site";
import { PwaInstallPrompt } from "./PwaInstallPrompt";

const NAV_ITEMS = [
  { label: "All Tools", href: "/tools" },
  { label: "Convert PDF", href: "/tools?category=pdf-to-other" },
  { label: "Convert to PDF", href: "/tools?category=convert-to-pdf" },
  { label: "Organize PDF", href: "/tools?category=organize-pdf" },
  { label: "Edit PDF", href: "/edit-pdf" },
  { label: "Compress PDF", href: "/compress-pdf" },
  { label: "OCR", href: "/ocr-pdf" },
  { label: "Security", href: "/tools?category=security" },
  { label: "About", href: "/about" },
];

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 shrink-0"
          aria-label={`${siteConfig.brandName} Home`}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-600 text-white shadow-xs">
            <FileStack className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="text-base font-bold tracking-tight text-slate-900">
              {siteConfig.brandName}
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
              100% Local &amp; Offline-First
            </span>
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="rounded-lg px-2.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-red-600 transition-colors whitespace-nowrap"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <PwaInstallPrompt compact />
          <Link
            href="/offline-manager"
            className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-red-300 hover:text-red-600 sm:inline-flex"
            title="Manage cached offline tools & OCR packs"
          >
            <Wifi className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            Offline Packs
          </Link>
          <span
            className="hidden items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 xl:inline-flex"
            title={siteConfig.privacyStatement}
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Local Only
          </span>

          <button
            type="button"
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden"
        >
          <div className="grid grid-cols-2 gap-1.5">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-red-600"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/offline-manager"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-red-600"
            >
              Offline Packs
            </Link>
            <Link
              href="/blog"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-red-600"
            >
              Guides &amp; Blog
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
