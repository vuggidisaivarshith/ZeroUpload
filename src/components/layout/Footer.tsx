import Link from "next/link";
import { ShieldCheck, FileStack } from "lucide-react";
import { siteConfig } from "@/config/site";
import { AdSlot } from "@/components/ads/AdSlot";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <AdSlot slotKey="footer" minHeightPx={90} className="mt-0 mb-8" />

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link href="/" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 text-white">
                <FileStack className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-base font-bold text-slate-900">
                {siteConfig.brandName}
              </span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {siteConfig.tagline} Built with a strict zero-upload, offline-first browser engine.
            </p>
            <div className="mt-4 inline-flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" aria-hidden="true" />
              <span>{siteConfig.privacyStatement}</span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900">
              Popular PDF Tools
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link href="/merge-pdf" className="hover:text-red-600">Merge PDF</Link></li>
              <li><Link href="/split-pdf" className="hover:text-red-600">Split PDF</Link></li>
              <li><Link href="/compress-pdf" className="hover:text-red-600">Compress PDF</Link></li>
              <li><Link href="/pdf-to-word" className="hover:text-red-600">PDF to Word</Link></li>
              <li><Link href="/word-to-pdf" className="hover:text-red-600">Word to PDF</Link></li>
              <li><Link href="/ocr-pdf" className="hover:text-red-600">OCR PDF</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900">
              Platform &amp; Offline
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link href="/tools" className="hover:text-red-600">All Document Tools</Link></li>
              <li><Link href="/offline-manager" className="hover:text-red-600">Offline Resource Manager</Link></li>
              <li><Link href="/batch-convert" className="hover:text-red-600">Batch Processing</Link></li>
              <li><Link href="/edit-pdf" className="hover:text-red-600">Interactive PDF Editor</Link></li>
              <li><Link href="/blog" className="hover:text-red-600">Guides &amp; Tutorials</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900">
              Trust &amp; Legal
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link href="/about" className="hover:text-red-600">About Us</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-red-600">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-red-600">Terms &amp; Conditions</Link></li>
              <li><Link href="/contact" className="hover:text-red-600">Contact Us</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>
            © 2026 {siteConfig.brandName} ({siteConfig.domain}). All local processing stays in your browser.
          </p>
          <p>No user registration • No cloud document storage • Offline-capable PWA</p>
        </div>
      </div>
    </footer>
  );
}
