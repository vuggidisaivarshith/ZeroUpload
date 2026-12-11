import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { siteConfig } from "@/config/site";
import { BLOG_POSTS } from "@/config/blog-posts";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { AdSlot } from "@/components/ads/AdSlot";

export const metadata: Metadata = {
  title: "Document Guides & Tutorials",
  description: `Practical offline PDF, OCR, security, and document conversion guides from ${siteConfig.brandName}.`,
  alternates: { canonical: "/blog" },
};

export default function BlogIndexPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: "Guides & Blog" }]}
      />
      <header className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900">
          Document Guides &amp; Tutorials
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Original technical guides for private, offline-first PDF, Office, OCR, and document security workflows.
        </p>
      </header>

      <AdSlot slotKey="blog" minHeightPx={90} />

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        {BLOG_POSTS.map((post) => (
          <Link
            key={post.slug}
            href={`/blog/${post.slug}`}
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:border-red-300 hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1 font-semibold text-red-600">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  {post.category}
                </span>
                <span>{post.readingTime}</span>
              </div>
              <h2 className="mt-3 text-lg font-bold text-slate-900 group-hover:text-red-600 transition-colors">
                {post.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {post.description}
              </p>
            </div>
            <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-red-600">
              Read guide <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
