import { test, expect } from "@playwright/test";

const VIEWPORTS = [
  { name: "360x800", width: 360, height: 800 },
  { name: "390x844", width: 390, height: 844 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "1366x768", width: 1366, height: 768 },
  { name: "1920x1080", width: 1920, height: 1080 },
];

test("responsive viewports render cleanly without horizontal overflow and capture screenshots", async ({
  page,
}) => {
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto("/", { waitUntil: "networkidle" });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow, `Horizontal overflow at ${vp.name}`).toBe(false);
    await page.screenshot({ path: `qa-screenshots/home-${vp.name}.png`, fullPage: false });

    await page.goto("/merge-pdf", { waitUntil: "networkidle" });
    const toolOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(toolOverflow, `Horizontal overflow on /merge-pdf at ${vp.name}`).toBe(false);
    await page.screenshot({ path: `qa-screenshots/merge-pdf-${vp.name}.png`, fullPage: false });
  }
});
