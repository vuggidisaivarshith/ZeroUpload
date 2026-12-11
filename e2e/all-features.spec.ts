import { expect, test, type Page } from "@playwright/test";
import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import { Document, Packer, Paragraph, TextRun } from "docx";
import ExcelJS from "exceljs";
import PptxGenJS from "pptxgenjs";
import JSZip from "jszip";
import zlib from "node:zlib";
import { TOOLS_REGISTRY } from "../src/config/tools-registry";

// Use existing localhost:3000 or playwright config baseURL
test.describe.configure({ mode: "serial" });

async function makePdf(
  textLines: string[],
  pageCount = 1,
  withEmbeddedPng = false
): Promise<Buffer> {
  const doc = await PDFDocument.create();
  doc.setTitle("Audit Fixture");
  doc.setAuthor("QA Runner");
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const reg = await doc.embedFont(StandardFonts.Helvetica);

  let embeddedImg: Awaited<ReturnType<PDFDocument["embedPng"]>> | null = null;
  if (withEmbeddedPng) {
    embeddedImg = await doc.embedPng(makeTinyPng());
  }

  for (let p = 0; p < pageCount; p++) {
    const page = doc.addPage([595, 842]);
    let y = 780;
    textLines.forEach((line, idx) => {
      page.drawText(`${line} (Page ${p + 1})`, {
        x: 50,
        y,
        size: idx === 0 ? 18 : 11,
        font: idx === 0 ? bold : reg,
      });
      y -= 28;
    });
    // Draw a clear 2-column table on page 1
    page.drawText("Item", { x: 50, y: 620, size: 11, font: bold });
    page.drawText("Amount", { x: 280, y: 620, size: 11, font: bold });
    page.drawText("Alpha", { x: 50, y: 598, size: 11, font: reg });
    page.drawText("100", { x: 280, y: 598, size: 11, font: reg });
    page.drawText("Beta", { x: 50, y: 576, size: 11, font: reg });
    page.drawText("250", { x: 280, y: 576, size: 11, font: reg });

    if (embeddedImg) {
      page.drawImage(embeddedImg, { x: 50, y: 400, width: 80, height: 80 });
    }
  }
  return Buffer.from(await doc.save());
}

function makeTinyPng(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(2, 0);
  ihdr.writeUInt32BE(2, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.from([
    0, 220, 38, 38, 255, 220, 38, 38, 255,
    0, 220, 38, 38, 255, 220, 38, 38, 255,
  ]);
  const idat = zlib.deflateSync(raw);
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c;
  }
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, "ascii");
    const body = Buffer.concat([t, data]);
    let c = -1;
    for (let i = 0; i < body.length; i++) {
      c = (c >>> 8) ^ crcTable[(c ^ body[i]) & 0xff];
    }
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE((c ^ -1) >>> 0, 0);
    return Buffer.concat([len, t, data, crc]);
  };
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

async function makeTinyJpgFromBrowser(page: Page): Promise<Buffer> {
  const b64 = await page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 240;
    c.height = 100;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 240, 100);
    ctx.fillStyle = "#000000";
    ctx.font = "bold 34px Arial";
    ctx.fillText("OCR 2026", 20, 62);
    const dataUrl = c.toDataURL("image/jpeg", 0.95);
    return dataUrl.split(",")[1];
  });
  return Buffer.from(b64, "base64");
}

async function makeTiffFromBrowser(page: Page, pdfBuf: Buffer): Promise<Buffer> {
  // Generate a genuine TIFF via our own /pdf-to-tiff tool!
  await page.goto("/pdf-to-tiff");
  await page.locator('input[type="file"]').setInputFiles({
    name: "src.pdf",
    mimeType: "application/pdf",
    buffer: pdfBuf,
  });
  await page.getByRole("button", { name: /Run PDF to TIFF/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({
    timeout: 20_000,
  });
  const [dl] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /^Download$/i }).click(),
  ]);
  const stream = await dl.createReadStream();
  const chunks: Buffer[] = [];
  for await (const ch of stream) chunks.push(Buffer.from(ch));
  return Buffer.concat(chunks);
}

async function makeDocxBuffer(): Promise<Buffer> {
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            children: [new TextRun({ text: "Sample Word Heading", bold: true })],
          }),
          new Paragraph({
            children: [new TextRun("Hello from browser Word to PDF test.")],
          }),
        ],
      },
    ],
  });
  return Buffer.from(await Packer.toArrayBuffer(doc));
}

async function makeXlsxBuffer(): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Budget");
  ws.addRow(["Category", "Amount"]);
  ws.addRow(["Cloud", 0]);
  ws.addRow(["Local", 500]);
  return Buffer.from(await wb.xlsx.writeBuffer());
}

async function makePptxBuffer(): Promise<Buffer> {
  const pptx = new PptxGenJS();
  const s = pptx.addSlide();
  s.addText("Local Presentation Title", { x: 1, y: 1, w: 6, h: 1, fontSize: 24 });
  const ab = (await pptx.write({ outputType: "uint8array" })) as Uint8Array;
  return Buffer.from(ab);
}

async function makeEpubBuffer(): Promise<Buffer> {
  const zip = new JSZip();
  zip.file(
    "META-INF/container.xml",
    '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'
  );
  zip.file(
    "OEBPS/content.opf",
    '<package><manifest><item id="c1" href="c1.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/></spine></package>'
  );
  zip.file(
    "OEBPS/c1.xhtml",
    "<html><body><h1>Chapter 1</h1><p>EPUB Browser Test</p></body></html>"
  );
  return Buffer.from(await zip.generateAsync({ type: "uint8array" }));
}

async function runToolAndDownloadFirst(
  page: Page,
  slug: string,
  files: Array<{ name: string; mimeType: string; buffer: Buffer }>,
  buttonRegex: RegExp,
  beforeClick?: () => Promise<void>
): Promise<Buffer> {
  const pageErrors: string[] = [];
  const onErr = (e: Error) => pageErrors.push(e.message);
  page.on("pageerror", onErr);

  await page.goto(`/${slug}`);
  await page.locator('input[type="file"]').first().setInputFiles(files);
  if (beforeClick) await beforeClick();

  const btn = page.getByRole("button", { name: buttonRegex });
  await expect(btn).toBeEnabled({ timeout: 10_000 });
  await btn.click();

  await expect(page.getByText(/Processing Complete/i)).toBeVisible({
    timeout: 30_000,
  });

  const [dl] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /^Download$/i }).first().click(),
  ]);
  const stream = await dl.createReadStream();
  const chunks: Buffer[] = [];
  for await (const ch of stream) chunks.push(Buffer.from(ch));

  page.off("pageerror", onErr);
  expect(pageErrors).toEqual([]);
  return Buffer.concat(chunks);
}

test("1. All 61 tool pages load HTTP 200 without errors or unimplemented notices", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });

  for (const tool of TOOLS_REGISTRY) {
    const resp = await page.goto(`/${tool.slug}`);
    expect(resp?.status(), `Route /${tool.slug} status`).toBe(200);
    await expect(page.locator("h1")).toContainText(tool.name);
    await expect(
      page.getByText(/Engine Pending Implementation/i)
    ).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test("2. Offline Resource Manager caches engine bundles cleanly", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/offline-manager");

  // Cache all 3 engine bundles
  const cacheButtons = page.getByRole("button", { name: /Cache Bundle/i });
  const count = await cacheButtons.count();
  for (let i = 0; i < count; i++) {
    await page.getByRole("button", { name: /Cache Bundle/i }).first().click();
    await expect(page.getByText(/Cached \d+ asset/i)).toBeVisible({
      timeout: 15_000,
    });
  }
  expect(errors).toEqual([]);
});

test("3. Module A (Organize PDF - all 14 tools) work in Chromium", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const pdf3 = await makePdf(["Main Heading", "Body line one."], 3);
  const pdf2 = await makePdf(["Insert Heading", "Extra line."], 2);

  // merge-pdf
  const merged = await runToolAndDownloadFirst(
    page,
    "merge-pdf",
    [
      { name: "a.pdf", mimeType: "application/pdf", buffer: pdf3 },
      { name: "b.pdf", mimeType: "application/pdf", buffer: pdf2 },
    ],
    /Run Merge PDF/i
  );
  expect((await PDFDocument.load(merged)).getPageCount()).toBe(5);

  // split-pdf
  const splitFirst = await runToolAndDownloadFirst(
    page,
    "split-pdf",
    [{ name: "s.pdf", mimeType: "application/pdf", buffer: pdf3 }],
    /Run Split PDF/i
  );
  expect((await PDFDocument.load(splitFirst)).getPageCount()).toBe(1);

  // extract-pages
  const extracted = await runToolAndDownloadFirst(
    page,
    "extract-pages",
    [{ name: "e.pdf", mimeType: "application/pdf", buffer: pdf3 }],
    /Run Extract Pages/i,
    async () => {
      await page.locator('input[type="text"]').fill("1, 3");
    }
  );
  expect((await PDFDocument.load(extracted)).getPageCount()).toBe(2);

  // delete-pages
  const deleted = await runToolAndDownloadFirst(
    page,
    "delete-pages",
    [{ name: "d.pdf", mimeType: "application/pdf", buffer: pdf3 }],
    /Run Delete Pages/i,
    async () => {
      await page.locator('input[type="text"]').fill("2");
    }
  );
  expect((await PDFDocument.load(deleted)).getPageCount()).toBe(2);

  // reorder-pages & organize-pdf
  const reordered = await runToolAndDownloadFirst(
    page,
    "reorder-pages",
    [{ name: "r.pdf", mimeType: "application/pdf", buffer: pdf3 }],
    /Run Reorder Pages/i,
    async () => {
      await expect(page.getByText(/Page 1/)).toBeVisible({ timeout: 10_000 });
    }
  );
  expect((await PDFDocument.load(reordered)).getPageCount()).toBe(3);

  const organized = await runToolAndDownloadFirst(
    page,
    "organize-pdf",
    [{ name: "o.pdf", mimeType: "application/pdf", buffer: pdf3 }],
    /Run Organize PDF/i,
    async () => {
      await expect(page.getByText(/Page 1/)).toBeVisible({ timeout: 10_000 });
    }
  );
  expect((await PDFDocument.load(organized)).getPageCount()).toBe(3);

  // rotate-pdf
  const rotated = await runToolAndDownloadFirst(
    page,
    "rotate-pdf",
    [{ name: "rot.pdf", mimeType: "application/pdf", buffer: pdf3 }],
    /Run Rotate PDF/i
  );
  expect((await PDFDocument.load(rotated)).getPage(0).getRotation().angle).toBe(90);

  // duplicate-pages
  const dup = await runToolAndDownloadFirst(
    page,
    "duplicate-pages",
    [{ name: "dup.pdf", mimeType: "application/pdf", buffer: pdf3 }],
    /Run Duplicate Pages/i
  );
  expect((await PDFDocument.load(dup)).getPageCount()).toBe(4);

  // crop-pdf
  const cropped = await runToolAndDownloadFirst(
    page,
    "crop-pdf",
    [{ name: "crop.pdf", mimeType: "application/pdf", buffer: pdf3 }],
    /Run Crop PDF/i
  );
  expect((await PDFDocument.load(cropped)).getPageCount()).toBe(3);

  // compare-pdf
  const compared = await runToolAndDownloadFirst(
    page,
    "compare-pdf",
    [
      { name: "orig.pdf", mimeType: "application/pdf", buffer: pdf3 },
      { name: "rev.pdf", mimeType: "application/pdf", buffer: pdf2 },
    ],
    /Run Compare PDF/i
  );
  expect(compared.toString("utf8")).toContain("PDF Comparison Report");

  // reverse-pdf
  const rev = await runToolAndDownloadFirst(
    page,
    "reverse-pdf",
    [{ name: "rev.pdf", mimeType: "application/pdf", buffer: pdf3 }],
    /Run Reverse PDF/i
  );
  expect((await PDFDocument.load(rev)).getPageCount()).toBe(3);

  // insert-pages
  const ins = await runToolAndDownloadFirst(
    page,
    "insert-pages",
    [
      { name: "base.pdf", mimeType: "application/pdf", buffer: pdf3 },
      { name: "extra.pdf", mimeType: "application/pdf", buffer: pdf2 },
    ],
    /Run Insert Pages/i
  );
  expect((await PDFDocument.load(ins)).getPageCount()).toBe(5);

  // replace-pages
  const rep = await runToolAndDownloadFirst(
    page,
    "replace-pages",
    [
      { name: "base.pdf", mimeType: "application/pdf", buffer: pdf3 },
      { name: "rep.pdf", mimeType: "application/pdf", buffer: pdf2 },
    ],
    /Run Replace Pages/i
  );
  expect((await PDFDocument.load(rep)).getPageCount()).toBe(4);

  // add-blank-pages
  const blank = await runToolAndDownloadFirst(
    page,
    "add-blank-pages",
    [{ name: "b.pdf", mimeType: "application/pdf", buffer: pdf3 }],
    /Run Add Blank Pages/i
  );
  expect((await PDFDocument.load(blank)).getPageCount()).toBe(4);
});

test("4. Module B & G (Compression, Repair, Security) work in Chromium", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const pdf = await makePdf(["Security & Compression Test"], 1);

  const comp = await runToolAndDownloadFirst(
    page,
    "compress-pdf",
    [{ name: "c.pdf", mimeType: "application/pdf", buffer: pdf }],
    /Run Compress PDF/i
  );
  expect((await PDFDocument.load(comp)).getPageCount()).toBe(1);

  const opt = await runToolAndDownloadFirst(
    page,
    "optimize-pdf-images",
    [{ name: "o.pdf", mimeType: "application/pdf", buffer: pdf }],
    /Run Optimize Images/i
  );
  expect((await PDFDocument.load(opt)).getPageCount()).toBe(1);

  const repaired = await runToolAndDownloadFirst(
    page,
    "repair-pdf",
    [{ name: "r.pdf", mimeType: "application/pdf", buffer: pdf }],
    /Run Repair PDF/i
  );
  expect((await PDFDocument.load(repaired)).getPageCount()).toBe(1);

  // Protect -> Unlock roundtrip in browser!
  const encrypted = await runToolAndDownloadFirst(
    page,
    "protect-pdf",
    [{ name: "p.pdf", mimeType: "application/pdf", buffer: pdf }],
    /Run Protect PDF/i,
    async () => {
      await page.locator('input[type="password"]').first().fill("Pass1234!");
    }
  );
  expect(encrypted.subarray(0, 5).toString("latin1")).toBe("%PDF-");

  const unlocked = await runToolAndDownloadFirst(
    page,
    "unlock-pdf",
    [{ name: "enc.pdf", mimeType: "application/pdf", buffer: encrypted }],
    /Run Unlock PDF/i,
    async () => {
      await page.locator('input[type="password"]').fill("Pass1234!");
    }
  );
  expect((await PDFDocument.load(unlocked)).isEncrypted).toBe(false);

  const cleanMeta = await runToolAndDownloadFirst(
    page,
    "remove-metadata",
    [{ name: "m.pdf", mimeType: "application/pdf", buffer: pdf }],
    /Run Remove Metadata/i
  );
  expect((await PDFDocument.load(cleanMeta)).getAuthor() || "").toBe("");

  const secAudit = await runToolAndDownloadFirst(
    page,
    "security-inspector",
    [{ name: "sec.pdf", mimeType: "application/pdf", buffer: encrypted }],
    /Run Security Inspector/i
  );
  expect(JSON.parse(secAudit.toString("utf8")).isEncrypted).toBe(true);
});

test("5. Module C (All PDF -> Other formats) work in Chromium", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const pdf = await makePdf(["Quarterly Report", "Revenue overview line."], 1);

  const docx = await runToolAndDownloadFirst(
    page,
    "pdf-to-word",
    [{ name: "in.pdf", mimeType: "application/pdf", buffer: pdf }],
    /Run PDF to Word/i
  );
  expect(docx[0]).toBe(0x50); // PK zip header
  expect(docx[1]).toBe(0x4b);

  const xlsx = await runToolAndDownloadFirst(
    page,
    "pdf-to-excel",
    [{ name: "in.pdf", mimeType: "application/pdf", buffer: pdf }],
    /Run PDF to Excel/i
  );
  expect(xlsx[0]).toBe(0x50);

  const pptx = await runToolAndDownloadFirst(
    page,
    "pdf-to-pptx",
    [{ name: "in.pdf", mimeType: "application/pdf", buffer: pdf }],
    /Run PDF to PowerPoint/i
  );
  expect(pptx[0]).toBe(0x50);

  const png = await runToolAndDownloadFirst(
    page,
    "pdf-to-png",
    [{ name: "in.pdf", mimeType: "application/pdf", buffer: pdf }],
    /Run PDF to PNG/i
  );
  expect(png.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));

  const tiff = await makeTiffFromBrowser(page, pdf);
  expect(
    tiff.subarray(0, 2).toString("ascii") === "MM" ||
      tiff.subarray(0, 2).toString("ascii") === "II"
  ).toBe(true);

  const txt = await runToolAndDownloadFirst(
    page,
    "pdf-to-txt",
    [{ name: "in.pdf", mimeType: "application/pdf", buffer: pdf }],
    /Run PDF to TXT/i
  );
  expect(txt.toString("utf8")).toContain("Quarterly Report");

  const html = await runToolAndDownloadFirst(
    page,
    "pdf-to-html",
    [{ name: "in.pdf", mimeType: "application/pdf", buffer: pdf }],
    /Run PDF to HTML/i
  );
  expect(html.toString("utf8")).toContain("<h1>");

  const rtf = await runToolAndDownloadFirst(
    page,
    "pdf-to-rtf",
    [{ name: "in.pdf", mimeType: "application/pdf", buffer: pdf }],
    /Run PDF to RTF/i
  );
  expect(rtf.toString("utf8")).toContain("{\\rtf1");

  const md = await runToolAndDownloadFirst(
    page,
    "pdf-to-markdown",
    [{ name: "in.pdf", mimeType: "application/pdf", buffer: pdf }],
    /Run PDF to Markdown/i
  );
  expect(md.toString("utf8")).toContain("# Quarterly Report");

  const csv = await runToolAndDownloadFirst(
    page,
    "pdf-to-csv",
    [{ name: "in.pdf", mimeType: "application/pdf", buffer: pdf }],
    /Run PDF to CSV/i
  );
  expect(csv.toString("utf8")).toContain("Alpha,100");

  const pdfa = await runToolAndDownloadFirst(
    page,
    "pdf-to-pdfa",
    [{ name: "in.pdf", mimeType: "application/pdf", buffer: pdf }],
    /Run PDF to PDF\/A/i
  );
  expect((await PDFDocument.load(pdfa)).getPageCount()).toBe(1);
});

test("6. Module D (All Files -> PDF) work in Chromium", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/");
  const jpgBuf = await makeTinyJpgFromBrowser(page);
  const pngBuf = makeTinyPng();
  const pdfSrc = await makePdf(["TIFF Source"], 1);
  const tiffBuf = await makeTiffFromBrowser(page, pdfSrc);

  const checks: Array<{
    slug: string;
    name: string;
    mime: string;
    buf: Buffer;
    btn: RegExp;
  }> = [
    {
      slug: "word-to-pdf",
      name: "doc.docx",
      mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      buf: await makeDocxBuffer(),
      btn: /Run Word to PDF/i,
    },
    {
      slug: "excel-to-pdf",
      name: "sheet.xlsx",
      mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      buf: await makeXlsxBuffer(),
      btn: /Run Excel to PDF/i,
    },
    {
      slug: "ppt-to-pdf",
      name: "deck.pptx",
      mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      buf: await makePptxBuffer(),
      btn: /Run PPTX to PDF/i,
    },
    {
      slug: "jpg-to-pdf",
      name: "photo.jpg",
      mime: "image/jpeg",
      buf: jpgBuf,
      btn: /Run JPG to PDF/i,
    },
    {
      slug: "png-to-pdf",
      name: "img.png",
      mime: "image/png",
      buf: pngBuf,
      btn: /Run PNG to PDF/i,
    },
    {
      slug: "svg-to-pdf",
      name: "vec.svg",
      mime: "image/svg+xml",
      buf: Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80"><rect width="120" height="80" fill="#dc2626"/></svg>'
      ),
      btn: /Run SVG to PDF/i,
    },
    {
      slug: "tiff-to-pdf",
      name: "scan.tiff",
      mime: "image/tiff",
      buf: tiffBuf,
      btn: /Run TIFF to PDF/i,
    },
    {
      slug: "txt-to-pdf",
      name: "note.txt",
      mime: "text/plain",
      buf: Buffer.from("# Heading\n\nPlain text paragraph."),
      btn: /Run TXT to PDF/i,
    },
    {
      slug: "csv-to-pdf",
      name: "data.csv",
      mime: "text/csv",
      buf: Buffer.from("Name,Value\nAlpha,10"),
      btn: /Run CSV to PDF/i,
    },
    {
      slug: "html-to-pdf",
      name: "page.html",
      mime: "text/html",
      buf: Buffer.from("<html><body><h1>Hello</h1><p>World</p></body></html>"),
      btn: /Run HTML to PDF/i,
    },
    {
      slug: "rtf-to-pdf",
      name: "rich.rtf",
      mime: "application/rtf",
      buf: Buffer.from("{\\rtf1\\ansi Hello RTF\\par}"),
      btn: /Run RTF to PDF/i,
    },
    {
      slug: "epub-to-pdf",
      name: "book.epub",
      mime: "application/epub+zip",
      buf: await makeEpubBuffer(),
      btn: /Run EPUB to PDF/i,
    },
  ];

  for (const c of checks) {
    const out = await runToolAndDownloadFirst(
      page,
      c.slug,
      [{ name: c.name, mimeType: c.mime, buffer: c.buf }],
      c.btn
    );
    expect(
      (await PDFDocument.load(out)).getPageCount(),
      `Tool /${c.slug} produced valid PDF`
    ).toBeGreaterThanOrEqual(1);
  }
});

test("7. Module E, F, H (Edit, Stamping, Forms, Extract, OCR, Batch, Camera, Info, AI) work in Chromium", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const pdfWithImg = await makePdf(
    [
      "Privacy Engineering Overview",
      "Local document processing preserves sensitive user data on device. " +
        "Offline tools operate cleanly without network requests. " +
        "Table detection extracts structured values accurately.",
    ],
    1,
    true
  );

  // add-page-numbers, add-watermark, headers-footers
  expect(
    (
      await PDFDocument.load(
        await runToolAndDownloadFirst(
          page,
          "add-page-numbers",
          [{ name: "n.pdf", mimeType: "application/pdf", buffer: pdfWithImg }],
          /Run Page Numbers/i
        )
      )
    ).getPageCount()
  ).toBe(1);

  expect(
    (
      await PDFDocument.load(
        await runToolAndDownloadFirst(
          page,
          "add-watermark",
          [{ name: "w.pdf", mimeType: "application/pdf", buffer: pdfWithImg }],
          /Run Add Watermark/i
        )
      )
    ).getPageCount()
  ).toBe(1);

  expect(
    (
      await PDFDocument.load(
        await runToolAndDownloadFirst(
          page,
          "headers-footers",
          [{ name: "h.pdf", mimeType: "application/pdf", buffer: pdfWithImg }],
          /Run Headers & Footers/i
        )
      )
    ).getPageCount()
  ).toBe(1);

  // Interactive edit-pdf
  await page.goto("/edit-pdf");
  await page.locator('input[type="file"]').first().setInputFiles({
    name: "ed.pdf",
    mimeType: "application/pdf",
    buffer: pdfWithImg,
  });
  const editOverlay = page.locator("div.cursor-crosshair");
  await expect(editOverlay).toBeVisible({ timeout: 15_000 });
  const box = await editOverlay.boundingBox();
  await page.mouse.click(box!.x + 60, box!.y + 60);
  await page.getByRole("button", { name: /Save Edited PDF/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({
    timeout: 20_000,
  });

  // pdf-forms
  await page.goto("/pdf-forms");
  await page.locator('input[type="file"]').first().setInputFiles({
    name: "frm.pdf",
    mimeType: "application/pdf",
    buffer: pdfWithImg,
  });
  await page.getByRole("button", { name: /Add Field/i }).click();
  await page.getByRole("button", { name: /Save PDF Form/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({
    timeout: 20_000,
  });

  // extract-text, extract-images, extract-tables
  const extText = await runToolAndDownloadFirst(
    page,
    "extract-text",
    [{ name: "t.pdf", mimeType: "application/pdf", buffer: pdfWithImg }],
    /Run Extract Text/i
  );
  expect(extText.toString("utf8")).toContain("Privacy Engineering Overview");

  const extImg = await runToolAndDownloadFirst(
    page,
    "extract-images",
    [{ name: "i.pdf", mimeType: "application/pdf", buffer: pdfWithImg }],
    /Run Extract Images/i
  );
  expect(extImg.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));

  const extTbl = await runToolAndDownloadFirst(
    page,
    "extract-tables",
    [{ name: "tb.pdf", mimeType: "application/pdf", buffer: pdfWithImg }],
    /Run Extract Tables/i
  );
  expect(extTbl[0]).toBe(0x50);

  // metadata-viewer & summarize-pdf
  const metaJson = await runToolAndDownloadFirst(
    page,
    "metadata-viewer",
    [{ name: "m.pdf", mimeType: "application/pdf", buffer: pdfWithImg }],
    /Run Metadata Viewer/i
  );
  expect(JSON.parse(metaJson.toString("utf8")).metadata.author).toBe("QA Runner");

  const summary = await runToolAndDownloadFirst(
    page,
    "summarize-pdf",
    [{ name: "s.pdf", mimeType: "application/pdf", buffer: pdfWithImg }],
    /Run Summarize PDF/i
  );
  expect(summary.toString("utf8")).toContain("Local Extractive Summary");

  // translate-pdf honest local-model availability or on-device completion
  await page.goto("/translate-pdf");
  await page.locator('input[type="file"]').first().setInputFiles({
    name: "tr.pdf",
    mimeType: "application/pdf",
    buffer: pdfWithImg,
  });
  await page.getByRole("button", { name: /Run Translate PDF/i }).click();
  await expect(
    page.getByText(
      /On-device translation model|Processing Complete/i
    ).first()
  ).toBeVisible({ timeout: 15_000 });

  // scan-to-pdf manual photo fallback
  await page.goto("/scan-to-pdf");
  const jpgSample = await makeTinyJpgFromBrowser(page);
  await page.goto("/scan-to-pdf");
  await page.locator('input[type="file"]').setInputFiles({
    name: "scan.jpg",
    mimeType: "image/jpeg",
    buffer: jpgSample,
  });
  await page.getByRole("button", { name: /Create PDF/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({
    timeout: 15_000,
  });

  // batch-convert
  await page.goto("/batch-convert");
  await page.locator('input[type="file"]').setInputFiles([
    { name: "b1.pdf", mimeType: "application/pdf", buffer: pdfWithImg },
    { name: "b2.pdf", mimeType: "application/pdf", buffer: pdfWithImg },
  ]);
  await page.getByRole("button", { name: /Start Batch/i }).click();
  await expect(page.getByText(/Download All ZIP \(2\)/i)).toBeVisible({
    timeout: 25_000,
  });

  // OCR (image-to-text + ocr-pdf)
  await page.goto("/image-to-text");
  await page.locator('input[type="file"]').first().setInputFiles({
    name: "ocr.jpg",
    mimeType: "image/jpeg",
    buffer: jpgSample,
  });
  await page.getByRole("button", { name: /Run Image to Text/i }).click();
  await expect(page.getByText(/Processing Complete/i)).toBeVisible({
    timeout: 45_000,
  });
  await expect(page.locator("pre")).toContainText("OCR 2026");

  // ocr-pdf using cached eng pack
  const ocrPdfInput = await runToolAndDownloadFirst(
    page,
    "jpg-to-pdf",
    [{ name: "ocr.jpg", mimeType: "image/jpeg", buffer: jpgSample }],
    /Run JPG to PDF/i
  );
  const ocrOut = await runToolAndDownloadFirst(
    page,
    "ocr-pdf",
    [{ name: "scan.pdf", mimeType: "application/pdf", buffer: ocrPdfInput }],
    /Run OCR PDF/i
  );
  expect((await PDFDocument.load(ocrOut)).getPageCount()).toBe(1);
});
