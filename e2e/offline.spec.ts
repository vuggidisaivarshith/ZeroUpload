import { expect, test, type Page } from "@playwright/test";
import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import { Document, Packer, Paragraph, TextRun } from "docx";

async function makeSamplePdf(text: string): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage([595, 842]);
  page.drawText(text, { x: 50, y: 760, size: 16, font });
  page.drawText(
    "This document stays strictly on your device with zero server uploads. Local processing is verified offline.",
    { x: 50, y: 720, size: 11, font }
  );
  return Buffer.from(await doc.save());
}

async function makeDocxBuffer(): Promise<Buffer> {
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            children: [new TextRun({ text: "Offline Word Document", bold: true })],
          }),
          new Paragraph({
            children: [new TextRun("Converted 100% locally in airplane mode.")],
          }),
        ],
      },
    ],
  });
  return Buffer.from(await Packer.toArrayBuffer(doc));
}

async function makeOcrJpgBuffer(page: Page): Promise<Buffer> {
  const b64 = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 260;
    c.height = 100;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 260, 100);
    ctx.fillStyle = "#000000";
    ctx.font = "bold 34px Arial";
    ctx.fillText("OFFLINE 2026", 16, 62);
    return c.toDataURL("image/jpeg", 0.95).split(",")[1];
  });
  return Buffer.from(b64, "base64");
}

async function downloadFirst(page: Page): Promise<Buffer> {
  const [dl] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /^Download$/i }).click(),
  ]);
  const stream = await dl.createReadStream();
  const chunks: Buffer[] = [];
  for await (const c of stream) chunks.push(Buffer.from(c));
  return Buffer.concat(chunks);
}

test("all advertised offline features work with zero network transmissions after caching", async ({
  page,
}) => {
  test.setTimeout(180_000);

  // 1. Prepare offline assets & OCR language pack while online
  await page.goto("/offline-manager");
  await page.evaluate(async () => {
    if ("serviceWorker" in navigator) {
      await navigator.serviceWorker.ready;
    }
  });
  await page.reload();

  await page.getByRole("button", { name: /Cache Core Offline Suite/i }).click();
  await expect(page.getByText(/Prepared \d+ core offline routes/i)).toBeVisible({
    timeout: 45_000,
  });

  // Verify all 3 engine bundles report Cached Offline
  await expect(page.getByText("Cached Offline")).toHaveCount(3);

  // Download English OCR pack while online
  const engDownloadBtn = page.getByRole("button", { name: /^Download$/i }).first();
  if (await engDownloadBtn.isVisible().catch(() => false)) {
    await engDownloadBtn.click();
    await expect(page.getByText(/Cached OCR pack "eng"/i)).toBeVisible({
      timeout: 30_000,
    });
  }

  const pdfA = await makeSamplePdf("Offline Document Alpha");
  const pdfB = await makeSamplePdf("Offline Document Beta");
  const docxBuf = await makeDocxBuffer();
  const ocrJpg = await makeOcrJpgBuffer(page);

  // 2. Disconnect network completely & monitor all requests
  const nonGetRequests: string[] = [];
  const externalRequests: string[] = [];
  const leakedPayloads: string[] = [];
  const secretPassword = "SecretOfflinePass#2026!";

  page.on("request", (req) => {
    const url = req.url();
    if (req.method() !== "GET" && req.method() !== "HEAD") {
      nonGetRequests.push(`${req.method()} ${url}`);
    }
    if (!url.startsWith("http://127.0.0.1") && !url.startsWith("http://localhost") && !url.startsWith("blob:") && !url.startsWith("data:")) {
      externalRequests.push(`${req.method()} ${url}`);
    }
    const postData = req.postData() || "";
    if (
      postData.includes("Offline Document") ||
      postData.includes(secretPassword) ||
      url.includes(secretPassword)
    ) {
      leakedPayloads.push(`${req.method()} ${url}`);
    }
  });

  await page.context().setOffline(true);

  // 3. Verify /tools?category=... works offline via ignoreSearch
  await page.goto("/tools?category=organize-pdf");
  await expect(page.getByText("Merge PDF").first()).toBeVisible();

  // 4. Merge PDF offline
  await page.goto("/merge-pdf");
  await page.locator('input[type="file"]').setInputFiles([
    { name: "a.pdf", mimeType: "application/pdf", buffer: pdfA },
    { name: "b.pdf", mimeType: "application/pdf", buffer: pdfB },
  ]);
  await page.getByRole("button", { name: /Run Merge PDF/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });
  const merged = await downloadFirst(page);
  expect((await PDFDocument.load(merged)).getPageCount()).toBe(2);

  // 5. Split PDF offline
  await page.goto("/split-pdf");
  await page.locator('input[type="file"]').setInputFiles({
    name: "merged.pdf",
    mimeType: "application/pdf",
    buffer: merged,
  });
  await page.getByRole("button", { name: /Run Split PDF/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });

  // 6. Compress PDF offline
  await page.goto("/compress-pdf");
  await page.locator('input[type="file"]').setInputFiles({
    name: "a.pdf",
    mimeType: "application/pdf",
    buffer: pdfA,
  });
  await page.getByRole("button", { name: /Run Compress PDF/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });

  // 7. Protect & Unlock PDF offline (with password)
  await page.goto("/protect-pdf");
  await page.locator('input[type="file"]').setInputFiles({
    name: "a.pdf",
    mimeType: "application/pdf",
    buffer: pdfA,
  });
  await page.getByPlaceholder("Enter strong password").fill(secretPassword);
  await page.getByRole("button", { name: /Run Protect PDF/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });
  const protectedPdf = await downloadFirst(page);

  await page.goto("/unlock-pdf");
  await page.locator('input[type="file"]').setInputFiles({
    name: "locked.pdf",
    mimeType: "application/pdf",
    buffer: protectedPdf,
  });
  await page.getByPlaceholder("Enter PDF password").fill(secretPassword);
  await page.getByRole("button", { name: /Run Unlock PDF/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });
  const unlockedPdf = await downloadFirst(page);
  expect((await PDFDocument.load(unlockedPdf)).getPageCount()).toBe(1);

  // 8. PDF to JPG offline
  await page.goto("/pdf-to-jpg");
  await page.locator('input[type="file"]').setInputFiles({
    name: "a.pdf",
    mimeType: "application/pdf",
    buffer: pdfA,
  });
  await page.getByRole("button", { name: /Run PDF to JPG/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });

  // 9. PDF to Word & Word to PDF offline
  await page.goto("/pdf-to-word");
  await page.locator('input[type="file"]').setInputFiles({
    name: "a.pdf",
    mimeType: "application/pdf",
    buffer: pdfA,
  });
  await page.getByRole("button", { name: /Run PDF to Word/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });

  await page.goto("/word-to-pdf");
  await page.locator('input[type="file"]').setInputFiles({
    name: "doc.docx",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    buffer: docxBuf,
  });
  await page.getByRole("button", { name: /Run Word to PDF/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });

  // 10. Extract Text & Summarize PDF offline
  await page.goto("/extract-text");
  await page.locator('input[type="file"]').setInputFiles({
    name: "a.pdf",
    mimeType: "application/pdf",
    buffer: pdfA,
  });
  await page.getByRole("button", { name: /Run Extract Text/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });
  await expect(page.locator("pre")).toContainText("Offline Document Alpha");

  await page.goto("/summarize-pdf");
  await page.locator('input[type="file"]').setInputFiles({
    name: "a.pdf",
    mimeType: "application/pdf",
    buffer: pdfA,
  });
  await page.getByRole("button", { name: /Run Summarize PDF/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });

  // 11. Offline OCR (Image to Text & OCR PDF using cached eng pack)
  await page.goto("/image-to-text");
  await page.locator('input[type="file"]').first().setInputFiles({
    name: "scan.jpg",
    mimeType: "image/jpeg",
    buffer: ocrJpg,
  });
  await page.getByRole("button", { name: /Run Image to Text/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 45_000 });
  await expect(page.locator("pre")).toContainText("OFFLINE 2026");

  // Confirm zero network transmissions occurred
  expect(nonGetRequests).toEqual([]);
  expect(externalRequests).toEqual([]);
  expect(leakedPayloads).toEqual([]);
});
