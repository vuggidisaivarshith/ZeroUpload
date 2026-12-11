import { expect, test } from "@playwright/test";
import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import { BLOG_POSTS } from "../src/config/blog-posts";

test("all 8 blog pages load HTTP 200 with canonical, meta description, and JSON-LD", async ({
  page,
}) => {
  for (const post of BLOG_POSTS) {
    const resp = await page.goto(`/blog/${post.slug}`);
    expect(resp?.status()).toBe(200);
    await expect(page.locator("h1")).toContainText(post.title);
    const canonical = await page
      .locator('link[rel="canonical"]')
      .getAttribute("href");
    expect(canonical).toContain(`/blog/${post.slug}`);
    const desc = await page
      .locator('meta[name="description"]')
      .getAttribute("content");
    expect(desc?.length).toBeGreaterThan(20);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(
      1
    );
  }
});

test("security headers, SW cache headers, and AdSense disabled state are enforced", async ({
  page,
  request,
}) => {
  const adsenseRequests: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes("googlesyndication.com")) {
      adsenseRequests.push(req.url());
    }
  });

  const homeResp = await page.goto("/");
  expect(homeResp?.status()).toBe(200);
  const headers = homeResp?.headers() ?? {};
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["content-security-policy"]).toContain("default-src 'self'");

  expect(adsenseRequests).toEqual([]);
  await expect(page.locator("ins.adsbygoogle")).toHaveCount(0);

  const swResp = await request.get("/sw.js");
  expect(swResp.status()).toBe(200);
  expect(swResp.headers()["cache-control"]).toContain("no-store");
  expect(swResp.headers()["content-type"]).toContain("application/javascript");
});

test("handles multi-page PDF merge on 390x844 mobile viewport cleanly", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < 15; i++) {
    const p = doc.addPage([595, 842]);
    p.drawText(`Mobile Stress Page ${i + 1}`, { x: 50, y: 780, size: 14, font });
  }
  const buf = Buffer.from(await doc.save());

  await page.goto("/merge-pdf");
  await page.locator('input[type="file"]').setInputFiles([
    { name: "m1.pdf", mimeType: "application/pdf", buffer: buf },
    { name: "m2.pdf", mimeType: "application/pdf", buffer: buf },
  ]);
  await page.getByRole("button", { name: /Run Merge PDF/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByText(/30 page\(s\)/i)).toBeVisible();
});

test("production domain, email, sitemap.xml, robots.txt, /tools, and legal pages are configured cleanly", async ({
  page,
  request,
}) => {
  // sitemap.xml & robots.txt
  const sitemapResp = await request.get("/sitemap.xml");
  expect(sitemapResp.status()).toBe(200);
  const sitemapText = await sitemapResp.text();
  expect(sitemapText).toContain("https://zero-upload-mocha.vercel.app/merge-pdf");
  expect(sitemapText).not.toContain("example.com");

  const robotsResp = await request.get("/robots.txt");
  expect(robotsResp.status()).toBe(200);
  const robotsText = await robotsResp.text();
  expect(robotsText).toContain("https://zero-upload-mocha.vercel.app/sitemap.xml");
  expect(robotsText).not.toContain("example.com");

  // JS-rendered /tools directory
  await page.goto("/tools");
  await expect(page.locator("h1")).toContainText("All Document Tools");
  await expect(page.getByRole("searchbox")).toBeVisible();
  await expect(page.getByRole("link", { name: /Merge PDF/i }).first()).toBeVisible();

  // Legal & Contact pages + Footer
  for (const route of ["/terms", "/contact", "/privacy-policy", "/about"]) {
    const resp = await page.goto(route);
    expect(resp?.status()).toBe(200);
    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toContain("example.com");
    expect(bodyText).toContain("zero-upload-mocha.vercel.app");
  }
  await page.goto("/contact");
  await expect(page.locator("main")).toContainText("saivarshith@googlegroups.com");

  // Canonical URL on tool page
  await page.goto("/merge-pdf");
  const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
  expect(canonical).toBe("https://zero-upload-mocha.vercel.app/merge-pdf");
});
