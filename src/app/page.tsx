import Link from "next/link";
import {
  ArrowRight,
  Cpu,
  HardDrive,
  Lock,
  ShieldCheck,
  WifiOff,
  Zap,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import {
  TOOL_CATEGORIES,
  TOOLS_REGISTRY,
  getPopularTools,
} from "@/config/tools-registry";
import { ToolCard } from "@/components/common/ToolCard";
import { AdSlot } from "@/components/ads/AdSlot";
import { PwaInstallPrompt } from "@/components/layout/PwaInstallPrompt";
import { QuickHomeRouter } from "@/components/home/QuickHomeRouter";
import { JsonLd } from "@/components/common/JsonLd";

const HOME_FAQS = [
  {
    question: "Are my files really never uploaded to any server?",
    answer:
      "Yes. All document parsing, conversion, compression, OCR, and encryption run strictly inside your browser using JavaScript, Canvas, Web Workers, and WebAssembly. Your files remain in local memory on your device.",
  },
  {
    question: "Can I use these PDF and document tools without an internet connection?",
    answer:
      "Yes. Once the application shell and your chosen tools or OCR language packs are cached via the Offline Resource Manager, core PDF, image, and OCR workflows continue running in airplane mode.",
  },
  {
    question: "Is registration, a subscription, or an account required?",
    answer:
      "No. Every tool is free to use without sign-ups, accounts, watermarks, or cloud storage limits.",
  },
  {
    question: "Why do some Office or AI tools mention limitations?",
    answer:
      "Because nothing is sent to remote cloud servers, complex Word, Excel, or PowerPoint conversions rely on client-side browser reconstruction. We clearly disclose any layout or local-model limitations on each tool page.",
  },
];

export default function HomePage() {
  const popularTools = getPopularTools();

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.brandName,
    url: siteConfig.siteUrl,
    description: siteConfig.tagline,
  };

  return (
    <div>
      <JsonLd data={orgJsonLd} />

      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-red-50/40 via-white to-white px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-5xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-900">
            <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            100% Client-Side • Zero Uploads • Offline PWA
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            {siteConfig.tagline}
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Merge, split, compress, convert, edit, OCR, and secure PDFs, Office files, and images directly on your device.{" "}
            <strong className="font-semibold text-slate-900">
              {siteConfig.privacyStatement}
            </strong>
          </p>

          <QuickHomeRouter />

          <div className="mx-auto mt-6 max-w-2xl">
            <PwaInstallPrompt />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <AdSlot slotKey="homeTop" minHeightPx={90} />
      </div>

      {/* Popular Tools */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Popular Document Tools
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Fast, local browser engines with zero upload wait time.
            </p>
          </div>
          <Link
            href="/tools"
            className="inline-flex items-center gap-1 text-sm font-semibold text-red-600 hover:text-red-700"
          >
            View all {TOOLS_REGISTRY.length} tools
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {popularTools.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </section>

      {/* Conversion Categories */}
      <section className="border-y border-slate-200 bg-slate-50/70 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Tool Categories
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Modular local engines organized by workflow.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TOOL_CATEGORIES.map((cat) => {
              const count = TOOLS_REGISTRY.filter(
                (t) => t.category === cat.id
              ).length;
              return (
                <Link
                  key={cat.id}
                  href={cat.href}
                  className="group rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-red-300 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-red-600">
                      {cat.name}
                    </h3>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                      {count}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {cat.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <AdSlot slotKey="homeMid" minHeightPx={90} />
      </div>

      {/* All Tools Directory Snapshot */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Complete Document Utility Directory
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Every tool declares its real capability status, supported formats, and offline readiness.
            </p>
          </div>
          <Link
            href="/tools"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:border-red-300 hover:text-red-600"
          >
            Search &amp; Filter Tools
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {TOOLS_REGISTRY.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} compact />
          ))}
        </div>
      </section>

      {/* Privacy & Offline Architecture Explanation */}
      <section className="border-t border-slate-200 bg-slate-50 px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Why Local, Offline-First Processing Matters
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Conventional document websites upload your contracts, tax forms, medical scans, and spreadsheets to remote servers. {siteConfig.brandName} runs everything inside your device&apos;s own sandbox.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <Lock className="h-7 w-7 text-red-600" aria-hidden="true" />
              <h3 className="mt-4 text-base font-bold text-slate-900">
                Zero Server Uploads
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Files are read via the browser File API into local memory. Nothing is sent over the network, and temporary Object URLs are revoked automatically.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <WifiOff className="h-7 w-7 text-red-600" aria-hidden="true" />
              <h3 className="mt-4 text-base font-bold text-slate-900">
                Works in Airplane Mode
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Install as a Progressive Web App and cache processing engines and OCR language packs via the{" "}
                <Link href="/offline-manager" className="font-semibold text-red-600 underline">
                  Offline Resource Manager
                </Link>
                .
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <Cpu className="h-7 w-7 text-red-600" aria-hidden="true" />
              <h3 className="mt-4 text-base font-bold text-slate-900">
                Web Workers &amp; WebAssembly
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                PDF rendering, compression, OCR, and Office conversions run cleanly with chunked memory limits and responsive progress controls.
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 md:grid-cols-2">
            <div className="flex items-start gap-3">
              <Zap className="h-5 w-5 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Instant Local Speed
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Skip multi-megabyte upload and download queues — large PDFs process immediately at local RAM and CPU speed.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <HardDrive className="h-5 w-5 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  No Account or Cloud Retention
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Close the tab and your processed document data disappears from memory automatically.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SEO & Educational Overview + FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Frequently Asked Questions
        </h2>
        <div className="mt-6 space-y-4">
          {HOME_FAQS.map((faq) => (
            <details
              key={faq.question}
              className="group rounded-xl border border-slate-200 bg-white p-5"
            >
              <summary className="cursor-pointer list-none font-semibold text-slate-900 flex items-center justify-between gap-4">
                <span>{faq.question}</span>
                <span className="text-red-600 group-open:rotate-45 transition-transform text-lg leading-none">
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>

        <article className="mt-12 rounded-2xl border border-slate-200 bg-slate-50/70 p-6 sm:p-8">
          <h2 className="text-xl font-bold text-slate-900">
            Private PDF &amp; Office Processing Built for Modern Browsers
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-700">
            {siteConfig.brandName} combines open-source PDF engines, client-side spreadsheet and word-processing libraries, and WebAssembly optical character recognition into one unified productivity suite. Whether you are merging contracts, compressing scanned invoices, converting tables to Excel, or making scanned documents searchable in multiple languages, your sensitive files never leave your hardware.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-700">
            Explore step-by-step tutorials in our{" "}
            <Link href="/blog" className="font-semibold text-red-600 underline">
              Document Guides &amp; Blog
            </Link>{" "}
            or browse the{" "}
            <Link href="/tools" className="font-semibold text-red-600 underline">
              complete tool directory
            </Link>
            .
          </p>
        </article>
      </section>
    </div>
  );
}
