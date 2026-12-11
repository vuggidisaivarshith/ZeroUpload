import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { TOOLS_REGISTRY } from "@/config/tools-registry";
import { BLOG_POSTS } from "@/config/blog-posts";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.siteUrl;
  const staticRoutes = [
    "",
    "/tools",
    "/offline-manager",
    "/blog",
    "/about",
    "/contact",
    "/privacy-policy",
    "/terms",
  ];

  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${base}${route}`,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1.0 : 0.7,
  }));

  for (const tool of TOOLS_REGISTRY) {
    entries.push({
      url: `${base}/${tool.slug}`,
      changeFrequency: "monthly",
      priority: tool.popular ? 0.9 : 0.8,
    });
  }

  for (const post of BLOG_POSTS) {
    entries.push({
      url: `${base}/blog/${post.slug}`,
      changeFrequency: "monthly",
      priority: 0.75,
    });
  }

  return entries;
}
