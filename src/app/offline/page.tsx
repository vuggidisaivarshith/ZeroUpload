import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";

export const metadata: Metadata = {
  title: "Offline Mode",
  description: "Access cached local document tools while offline.",
};

export default function OfflineFallbackPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
        <WifiOff className="h-8 w-8" aria-hidden="true" />
      </div>
      <h1 className="text-3xl font-extrabold text-slate-900">
        You Are Currently Offline
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-600">
        This specific page was not cached yet, or your connection dropped. Any previously cached PDF, image, and OCR tools remain ready to use locally on your device.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
        >
          Go to Homepage
        </Link>
        <Link
          href="/tools"
          className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          Browse Cached Tools
        </Link>
      </div>
    </div>
  );
}
