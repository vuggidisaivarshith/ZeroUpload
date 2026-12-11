import { expect, test } from "@playwright/test";
import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";

async function buildSamplePdfBytes(text: string): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage([400, 400]);
  page.drawText(text, { x: 40, y: 200, size: 18, font });
  const bytes = await doc.save();
  return Buffer.from(bytes);
}

test("core pages render without console errors and pass mobile layout check", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });

  for (const route of [
    "/",
    "/tools",
    "/offline-manager",
    "/blog",
    "/blog/how-to-merge-pdf-files",
    "/about",
    "/privacy-policy",
    "/terms",
    "/contact",
  ]) {
    const resp = await page.goto(route);
    expect(resp?.status()).toBe(200);
  }

  // Mobile responsive overflow check
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
  );
  expect(hasHorizontalOverflow).toBe(false);
  expect(errors).toEqual([]);
});

test("merges PDFs locally with zero upload requests and verifies output PDF", async ({
  page,
}) => {
  const uploadRequests: string[] = [];
  page.on("request", (req) => {
    if (req.method() !== "GET") uploadRequests.push(`${req.method()} ${req.url()}`);
  });

  const pdfA = await buildSamplePdfBytes("First Document");
  const pdfB = await buildSamplePdfBytes("Second Document");

  await page.goto("/merge-pdf");
  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles([
    { name: "first.pdf", mimeType: "application/pdf", buffer: pdfA },
    { name: "second.pdf", mimeType: "application/pdf", buffer: pdfB },
  ]);

  await expect(page.getByText("Selected Files (2)")).toBeVisible();
  await page.getByRole("button", { name: /Run Merge PDF/i }).click();

  await expect(page.getByText(/Processing Complete/i)).toBeVisible({
    timeout: 20_000,
  });

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /^Download$/i }).click(),
  ]);
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const c of stream) chunks.push(Buffer.from(c));
  const mergedBuf = Buffer.concat(chunks);

  const loaded = await PDFDocument.load(mergedBuf);
  expect(loaded.getPageCount()).toBe(2);
  expect(uploadRequests).toEqual([]);
});

test("renders PDF to JPG via browser Canvas & PDF.js worker", async ({
  page,
}) => {
  const pdf = await buildSamplePdfBytes("Render To JPG");
  await page.goto("/pdf-to-jpg");
  await page.locator('input[type="file"]').setInputFiles({
    name: "render.pdf",
    mimeType: "application/pdf",
    buffer: pdf,
  });

  await page.getByRole("button", { name: /Run PDF to JPG/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({
    timeout: 20_000,
  });

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /^Download$/i }).click(),
  ]);
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const c of stream) chunks.push(Buffer.from(c));
  const jpgBuf = Buffer.concat(chunks);
  // JPEG magic bytes FF D8 FF
  expect(jpgBuf[0]).toBe(0xff);
  expect(jpgBuf[1]).toBe(0xd8);
  expect(jpgBuf[2]).toBe(0xff);
});

test("permanently destroys underlying text on redacted pages", async ({
  page,
}) => {
  const secretText = "TOPSECRET_SSN_9988";
  const pdf = await buildSamplePdfBytes(secretText);

  await page.goto("/redact-pdf");
  await page.locator('input[type="file"]').setInputFiles({
    name: "secret.pdf",
    mimeType: "application/pdf",
    buffer: pdf,
  });

  const overlay = page.locator("div.cursor-crosshair");
  await expect(overlay).toBeVisible({ timeout: 15_000 });
  const box = await overlay.boundingBox();
  expect(box).not.toBeNull();

  // Drag redaction box across center of page where text sits
  await page.mouse.move(box!.x + 10, box!.y + 10);
  await page.mouse.down();
  await page.mouse.move(box!.x + box!.width - 10, box!.y + box!.height - 10);
  await page.mouse.up();

  await page.getByRole("button", { name: /Apply Permanent Redaction/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({
    timeout: 20_000,
  });

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /^Download$/i }).click(),
  ]);
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const c of stream) chunks.push(Buffer.from(c));
  const redactedBytes = new Uint8Array(Buffer.concat(chunks));

  // Verify via pdfjs-dist that ZERO characters of the secret remain recoverable
  const doc = await pdfjs.getDocument({ data: redactedBytes }).promise;
  const p = await doc.getPage(1);
  const tc = await p.getTextContent();
  const extracted = tc.items
    .map((it) => ("str" in it ? it.str : ""))
    .join(" ");
  expect(extracted).not.toContain("TOPSECRET");
  expect(extracted).not.toContain("9988");
});

test("caches core offline suite and merges PDFs while browser is offline", async ({
  page,
  context,
}) => {
  await page.goto("/offline-manager");
  await page.evaluate(async () => {
    if ("serviceWorker" in navigator) {
      await navigator.serviceWorker.ready;
    }
  });

  await page.getByRole("button", { name: /Cache Core Offline Suite/i }).click();
  await expect(page.getByText(/Prepared \d+ core offline routes/i)).toBeVisible({
    timeout: 25_000,
  });

  // Disconnect network
  await context.setOffline(true);
  await page.goto("/merge-pdf");

  const pdfA = await buildSamplePdfBytes("Offline A");
  const pdfB = await buildSamplePdfBytes("Offline B");
  await page.locator('input[type="file"]').setInputFiles([
    { name: "offA.pdf", mimeType: "application/pdf", buffer: pdfA },
    { name: "offB.pdf", mimeType: "application/pdf", buffer: pdfB },
  ]);

  await page.getByRole("button", { name: /Run Merge PDF/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({
    timeout: 20_000,
  });
});
