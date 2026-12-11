import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { siteConfig } from "@/config/site";
import {
  TOOLS_REGISTRY,
  TOOL_CATEGORIES,
  getToolBySlug,
} from "@/config/tools-registry";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { JsonLd } from "@/components/common/JsonLd";
import { ToolCard } from "@/components/common/ToolCard";
import { ToolWorkspaceRouter } from "@/components/common/ToolWorkspaceRouter";
import { AdSlot } from "@/components/ads/AdSlot";

export function generateStaticParams() {
  return TOOLS_REGISTRY.map((tool) => ({
    toolSlug: tool.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ toolSlug: string }>;
}): Promise<Metadata> {
  const { toolSlug } = await params;
  const tool = getToolBySlug(toolSlug);
  if (!tool) return {};

  return {
    title: tool.seoTitle,
    description: tool.seoDescription,
    alternates: {
      canonical: `/${tool.slug}`,
    },
    openGraph: {
      title: `${tool.seoTitle} | ${siteConfig.brandName}`,
      description: tool.seoDescription,
      url: `${siteConfig.siteUrl}/${tool.slug}`,
      type: "website",
    },
  };
}

export default async function ToolPage({
  params,
}: {
  params: Promise<{ toolSlug: string }>;
}) {
  const { toolSlug } = await params;
  const tool = getToolBySlug(toolSlug);
  if (!tool) {
    notFound();
  }

  const category = TOOL_CATEGORIES.find((c) => c.id === tool.category);
  const relatedTools = tool.relatedSlugs
    .map((slug) => getToolBySlug(slug))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const webAppJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: tool.name,
    url: `${siteConfig.siteUrl}/${tool.slug}`,
    description: tool.description,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: siteConfig.siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: category?.name || "Tools",
        item: `${siteConfig.siteUrl}/tools?category=${tool.category}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: tool.name,
        item: `${siteConfig.siteUrl}/${tool.slug}`,
      },
    ],
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <JsonLd data={webAppJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />

      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          {
            label: category?.name || "Tools",
            href: category?.href || "/tools",
          },
          { label: tool.name },
        ]}
      />

      <header className="mb-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          {tool.name}
        </h1>
        <p className="mt-2 text-base text-slate-600">{tool.description}</p>
      </header>

      <ToolWorkspaceRouter tool={tool} />

      <AdSlot slotKey="toolTop" minHeightPx={90} />

      {/* Privacy & Compatibility Grid */}
      <section className="mt-8 grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:grid-cols-3">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Privacy Guarantee
          </h2>
          <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-emerald-900 font-medium">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" aria-hidden="true" />
            {siteConfig.privacyStatement}
          </p>
        </div>
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Offline Compatibility
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
            {tool.offlineNote ||
              (tool.offlineCompatible
                ? "Works offline after initial application caching."
                : "Requires online connection.")}
          </p>
        </div>
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Local Engine
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
            {tool.engineDependencies.join(" + ")} • Max {tool.maxFileSizeMB} MB
          </p>
        </div>
      </section>

      {/* Instructions */}
      <section className="mt-10">
        <h2 className="text-xl font-bold text-slate-900">
          How to Use {tool.name}
        </h2>
        <ol className="mt-4 space-y-2.5">
          {tool.instructions.map((step, i) => (
            <li
              key={i}
              className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* FAQs */}
      {tool.faqs.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-bold text-slate-900">
            Frequently Asked Questions
          </h2>
          <div className="mt-4 space-y-3">
            {tool.faqs.map((faq) => (
              <details
                key={faq.question}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <summary className="cursor-pointer font-semibold text-sm text-slate-900">
                  {faq.question}
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>
      )}

      <AdSlot slotKey="toolBottom" minHeightPx={90} />

      {/* Related Tools */}
      {relatedTools.length > 0 && (
        <section className="mt-10 border-t border-slate-200 pt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Related Tools</h2>
            <Link
              href="/tools"
              className="text-xs font-semibold text-red-600 hover:underline"
            >
              Browse all tools →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {relatedTools.map((rel) => (
              <ToolCard key={rel.slug} tool={rel} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
