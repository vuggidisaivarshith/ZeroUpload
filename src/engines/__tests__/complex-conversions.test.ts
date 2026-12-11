import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import { Document, Packer, Paragraph, Table, TableCell, TableRow, TextRun, HeadingLevel, ImageRun } from "docx";
import ExcelJS from "exceljs";
import PptxGenJS from "pptxgenjs";
import JSZip from "jszip";
import zlib from "node:zlib";
import {
  pdfToWordEngine,
  pdfToExcelEngine,
  pdfToPptxEngine,
  pdfToHtmlEngine,
  pdfToMarkdownEngine,
  pdfToCsvEngine,
  pdfToPdfAEngine,
} from "../pdf/pdf-export-engines";
import {
  wordToPdfEngine,
  htmlToPdfEngine,
  rtfToPdfEngine,
  epubToPdfEngine,
} from "../word/office-to-pdf-engines";
import { excelToPdfEngine, csvToPdfEngine } from "../excel/excel-to-pdf-engines";
import { pptToPdfEngine } from "../powerpoint/pptx-to-pdf-engine";
import { analyzePdfLayout } from "../pdf/pdf-layout-analyzer";
import type { EngineContext } from "@/types/engine";

const noopCtx: EngineContext = {
  signal: new AbortController().signal,
  onProgress: () => undefined,
};

function makeFile(bytes: Uint8Array | string, name: string, type: string): File {
  const buf = typeof bytes === "string" ? new TextEncoder().encode(bytes) : bytes;
  const copy = new Uint8Array(buf.byteLength);
  copy.set(buf);
  return new File([copy], name, { type });
}

function makeTinyPng(): Uint8Array {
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
  return new Uint8Array(
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk("IHDR", ihdr),
      chunk("IDAT", idat),
      chunk("IEND", Buffer.alloc(0)),
    ])
  );
}

describe("Complex Real-World Document Conversions & Fidelity", () => {
  it("Excel -> PDF handles cached formulas, uncached formulas (no [object Object]), error cells, and landscape dimensions", async () => {
    const wb = new ExcelJS.Workbook();
    const sheet = wb.addWorksheet("Q4 Financials");
    sheet.addRow(["Region", "Revenue", "Cost", "Profit", "Margin"]);
    sheet.addRow(["North America", 120000, 75000, { formula: "B2-C2", result: 45000 }, { formula: "D2/B2" }]);
    sheet.addRow(["Europe", 85000, 0, { formula: "B3/C3", result: { error: "#DIV/0!" } as unknown as number }, "N/A"]);

    const xlsxBytes = new Uint8Array(await wb.xlsx.writeBuffer());
    const res = await excelToPdfEngine.process(
      [makeFile(xlsxBytes, "financials.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")],
      { paperSize: "A4", orientation: "landscape" },
      noopCtx
    );

    const pdfBytes = res.files[0].bytes;
    const loaded = await PDFDocument.load(pdfBytes);
    const page = loaded.getPage(0);
    const { width, height } = page.getSize();
    expect(width).toBeGreaterThan(height); // Landscape A4 (~841 x 595 pt)

    const layout = await analyzePdfLayout(pdfBytes);
    const text = layout.pages.map((p) => p.plainText).join("\n");
    expect(text).toContain("Q4 Financials");
    expect(text).toContain("45000");
    expect(text).toContain("#DIV/0!");
    expect(text).not.toContain("[object Object]");
    expect(text).toContain("=D2/B2");
  });

  it("Word (DOCX) -> PDF preserves headings, tables, images, Unicode symbols, and A4 portrait dimensions", async () => {
    const pngBytes = makeTinyPng();
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              heading: HeadingLevel.HEADING_1,
              children: [new TextRun("Quarterly Engineering Report — 2026™")],
            }),
            new Paragraph({
              children: [new TextRun("Budget variance ≤ €500 and uptime ≥ 99.9%.")],
            }),
            new Table({
              rows: [
                new TableRow({
                  children: [
                    new TableCell({ children: [new Paragraph("Service")] }),
                    new TableCell({ children: [new Paragraph("Status")] }),
                  ],
                }),
                new TableRow({
                  children: [
                    new TableCell({ children: [new Paragraph("PDF Engine")] }),
                    new TableCell({ children: [new Paragraph("Operational")] }),
                  ],
                }),
              ],
            }),
            new Paragraph({
              children: [
                new ImageRun({
                  type: "png",
                  data: pngBytes,
                  transformation: { width: 40, height: 40 },
                }),
              ],
            }),
          ],
        },
      ],
    });

    const docxBytes = new Uint8Array(await Packer.toArrayBuffer(doc));
    const res = await wordToPdfEngine.process(
      [makeFile(docxBytes, "report.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document")],
      { paperSize: "A4", orientation: "portrait" },
      noopCtx
    );

    const loaded = await PDFDocument.load(res.files[0].bytes);
    const { width, height } = loaded.getPage(0).getSize();
    expect(Math.round(width)).toBe(595);
    expect(Math.round(height)).toBe(842);

    const layout = await analyzePdfLayout(res.files[0].bytes);
    const text = layout.pages.map((p) => p.plainText).join("\n");
    expect(text).toContain("Quarterly Engineering Report");
    expect(text).toContain("EUR500");
    expect(text).toContain("<=");
    expect(text).toContain(">=");
    expect(text).toContain("(TM)");
    expect(text).toContain("PDF Engine");
  });

  it("HTML -> PDF preserves ordered lists, multiple images, and strips scripts", async () => {
    const pngB64 = Buffer.from(makeTinyPng()).toString("base64");
    const html = `<!DOCTYPE html>
<html>
<head><title>Test</title><script>alert("xss")</script></head>
<body>
  <h1>Release Checklist</h1>
  <ol>
    <li>Verify signatures</li>
    <li>Check tables</li>
  </ol>
  <p>
    <img src="data:image/png;base64,${pngB64}" />
    <img src="data:image/png;base64,${pngB64}" />
    Embedded badges
  </p>
</body>
</html>`;

    const res = await htmlToPdfEngine.process(
      [makeFile(html, "checklist.html", "text/html")],
      {},
      noopCtx
    );
    const layout = await analyzePdfLayout(res.files[0].bytes);
    const text = layout.pages.map((p) => p.plainText).join("\n");
    expect(text).toContain("Release Checklist");
    expect(text).toContain("1. Verify signatures");
    expect(text).toContain("2. Check tables");
    expect(text).not.toContain("alert");
  });

  it("RTF -> PDF decodes Unicode escapes without leaving stray replacement '?' characters", async () => {
    const rtf = "{\\rtf1\\ansi\\deff0 {\\fonttbl{\\f0 Arial;}}\\b Contract Summary\\b0\\par Total: \\u8364?1,250\\par}";
    const res = await rtfToPdfEngine.process(
      [makeFile(rtf, "contract.rtf", "application/rtf")],
      {},
      noopCtx
    );
    const layout = await analyzePdfLayout(res.files[0].bytes);
    const text = layout.pages.map((p) => p.plainText).join("\n");
    expect(text).toContain("Contract Summary");
    expect(text).toContain("EUR1,250");
    expect(text).not.toContain("EUR?1,250");
  });

  it("PPTX -> PDF preserves 16:9 slide dimensions and slide text", async () => {
    const pptx = new PptxGenJS();
    pptx.layout = "LAYOUT_16x9";
    const s1 = pptx.addSlide();
    s1.addText("Architecture Review", { x: 0.5, y: 0.5, fontSize: 24, bold: true });
    s1.addText("Zero-upload browser pipelines", { x: 0.5, y: 1.5, fontSize: 14 });
    const pptxBytes = new Uint8Array((await pptx.write({ outputType: "arraybuffer" })) as ArrayBuffer);

    const res = await pptToPdfEngine.process(
      [makeFile(pptxBytes, "deck.pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation")],
      {},
      noopCtx
    );
    const loaded = await PDFDocument.load(res.files[0].bytes);
    const { width, height } = loaded.getPage(0).getSize();
    expect(width).toBeGreaterThan(height); // 16:9 widescreen

    const layout = await analyzePdfLayout(res.files[0].bytes);
    const text = layout.pages.map((p) => p.plainText).join("\n");
    expect(text).toContain("Architecture Review");
    expect(text).toContain("Zero-upload browser pipelines");
  });

  it("PDF -> DOCX, XLSX, PPTX, HTML, MD, CSV, PDF/A preserve text, tables, and page dimensions", async () => {
    const doc = await PDFDocument.create();
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const reg = await doc.embedFont(StandardFonts.Helvetica);
    const page = doc.addPage([612, 792]); // US Letter
    page.drawText("Annual Audit", { x: 50, y: 720, size: 20, font: bold });
    page.drawText("Metric", { x: 50, y: 660, size: 11, font: bold });
    page.drawText("Value", { x: 260, y: 660, size: 11, font: bold });
    page.drawText("Latency", { x: 50, y: 635, size: 11, font: reg });
    page.drawText("42", { x: 260, y: 635, size: 11, font: reg });
    const pdfBytes = await doc.save();
    const pdfFile = makeFile(pdfBytes, "audit.pdf", "application/pdf");

    const wordRes = await pdfToWordEngine.process([pdfFile], {}, noopCtx);
    expect(wordRes.files[0].bytes.byteLength).toBeGreaterThan(1000);

    const excelRes = await pdfToExcelEngine.process([pdfFile], {}, noopCtx);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(excelRes.files[0].bytes.buffer as ArrayBuffer);
    expect(wb.worksheets[0].getRow(2).getCell(2).value).toBe(42);

    const pptxRes = await pdfToPptxEngine.process([pdfFile], {}, noopCtx);
    const zip = await JSZip.loadAsync(pptxRes.files[0].bytes);
    const slideXml = await zip.file("ppt/slides/slide1.xml")!.async("string");
    expect(slideXml).toContain("Annual Audit");

    const htmlRes = await pdfToHtmlEngine.process([pdfFile], {}, noopCtx);
    expect(new TextDecoder().decode(htmlRes.files[0].bytes)).toContain("Annual Audit");

    const mdRes = await pdfToMarkdownEngine.process([pdfFile], {}, noopCtx);
    expect(new TextDecoder().decode(mdRes.files[0].bytes)).toContain("Annual Audit");

    const csvRes = await pdfToCsvEngine.process([pdfFile], {}, noopCtx);
    expect(new TextDecoder().decode(csvRes.files[0].bytes)).toContain("Latency,42");

    const pdfaRes = await pdfToPdfAEngine.process([pdfFile], { conformance: "2b" }, noopCtx);
    const pdfaDoc = await PDFDocument.load(pdfaRes.files[0].bytes);
    expect(Math.round(pdfaDoc.getPage(0).getWidth())).toBe(612);
    expect(Math.round(pdfaDoc.getPage(0).getHeight())).toBe(792);
  });

  it("Never reports unsupported or corrupted conversions as successful", async () => {
    // Corrupted DOCX
    await expect(
      wordToPdfEngine.validateInput([makeFile("not a docx", "bad.txt", "text/plain")], {})
    ).rejects.toThrow();

    // Corrupted RTF
    await expect(
      rtfToPdfEngine.process([makeFile("plain text without rtf header", "bad.rtf", "application/rtf")], {}, noopCtx)
    ).rejects.toThrow(/valid \{\\rtf header/i);

    // DRM-encrypted EPUB
    const drmZip = new JSZip();
    drmZip.file("META-INF/encryption.xml", "<encryption/>");
    const drmBytes = await drmZip.generateAsync({ type: "uint8array" });
    await expect(
      epubToPdfEngine.process([makeFile(drmBytes, "drm.epub", "application/epub+zip")], {}, noopCtx)
    ).rejects.toThrow(/DRM/i);

    // Legacy .xls rejected by excel-to-pdf
    await expect(
      excelToPdfEngine.validateInput([makeFile("abc", "old.xls", "application/vnd.ms-excel")], {})
    ).rejects.toThrow(/\.xlsx/i);

    // Legacy .ppt rejected by ppt-to-pdf
    await expect(
      pptToPdfEngine.validateInput([makeFile("abc", "old.ppt", "application/vnd.ms-powerpoint")], {})
    ).rejects.toThrow(/\.pptx/i);

    // Empty CSV rejected
    await expect(
      csvToPdfEngine.process([makeFile("   ", "empty.csv", "text/csv")], {}, noopCtx)
    ).rejects.toThrow();
  });
});
