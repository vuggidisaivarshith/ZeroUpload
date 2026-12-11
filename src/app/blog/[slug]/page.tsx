import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { BLOG_POSTS, getBlogPostBySlug } from "@/config/blog-posts";
import { getToolBySlug } from "@/config/tools-registry";
import { siteConfig } from "@/config/site";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { JsonLd } from "@/components/common/JsonLd";
import { AdSlot } from "@/components/ads/AdSlot";

export function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) return {};

  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: post.title,
      description: post.description,
      type: "article",
      url: `${siteConfig.siteUrl}/blog/${post.slug}`,
    },
  };
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) notFound();

  const relatedTool = getToolBySlug(post.relatedToolSlug);

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    datePublished: post.publishedAt,
    author: {
      "@type": "Organization",
      name: siteConfig.brandName,
    },
    publisher: {
      "@type": "Organization",
      name: siteConfig.brandName,
    },
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <JsonLd data={articleJsonLd} />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Guides & Blog", href: "/blog" },
          { label: post.title },
        ]}
      />

      <header>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="font-semibold text-red-600">{post.category}</span>
          <span>•</span>
          <span>{post.readingTime}</span>
          <span>•</span>
          <time dateTime={post.publishedAt}>{post.publishedAt}</time>
        </div>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          {post.title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          {post.description}
        </p>
      </header>

      <AdSlot slotKey="blog" minHeightPx={90} />

      <div className="mt-8 space-y-8">
        {post.sections.map((sec) => (
          <section key={sec.heading}>
            <h2 className="text-xl font-bold text-slate-900">{sec.heading}</h2>
            <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-700">
              {sec.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          </section>
        ))}
      </div>

      {relatedTool && (
        <aside className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            {siteConfig.privacyStatement}
          </div>
          <h3 className="mt-2 text-lg font-bold text-slate-900">
            Try {relatedTool.name} Now
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            {relatedTool.description}
          </p>
          <Link
            href={`/${relatedTool.slug}`}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            Open {relatedTool.name}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </aside>
      )}
    </article>
  );
}
