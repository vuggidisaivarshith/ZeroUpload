import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";

export const metadata: Metadata = {
  title: "About Us",
  description: `Learn how ${siteConfig.brandName} processes PDFs, Office files, and images 100% locally in your browser.`,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About Us" }]} />
      <h1 className="text-3xl font-extrabold text-slate-900">
        About {siteConfig.brandName}
      </h1>
      <p className="mt-4 text-base leading-relaxed text-slate-700">
        {siteConfig.brandName} ({siteConfig.domain}) was built around one simple architectural rule:{" "}
        <strong>{siteConfig.privacyStatement}</strong>
      </p>
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <h2 className="text-lg font-bold text-slate-900">
            Client-Side, Offline-First Architecture
          </h2>
          <p className="mt-2">
            Instead of sending your personal contracts, IDs, spreadsheets, or presentations to remote cloud queues, our modular document engines run directly inside your browser via JavaScript, HTML5 Canvas, Web Workers, and WebAssembly.
          </p>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">
            Honest Engineering &amp; Transparency
          </h2>
          <p className="mt-2">
            Every tool in our{" "}
            <Link href="/tools" className="font-semibold text-red-600 underline">
              tools directory
            </Link>{" "}
            displays its exact capability status, library dependencies, and known limitations. We never inflate compression metrics, simulate conversions, or silently forward text to cloud AI services.
          </p>
        </section>
      </div>
    </div>
  );
}
