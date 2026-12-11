import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import mammoth from "mammoth";
import ExcelJS from "exceljs";
import JSZip from "jszip";
import {
  pdfToCsvEngine,
  pdfToExcelEngine,
  pdfToHtmlEngine,
  pdfToMarkdownEngine,
  pdfToPdfAEngine,
  pdfToPptxEngine,
  pdfToRtfEngine,
  pdfToTxtEngine,
  pdfToWordEngine,
} from "@/engines/pdf/pdf-export-engines";
import {
  epubToPdfEngine,
  htmlToPdfEngine,
  rtfToPdfEngine,
  txtToPdfEngine,
  wordToPdfEngine,
} from "@/engines/word/office-to-pdf-engines";
import {
  csvToPdfEngine,
  excelToPdfEngine,
} from "@/engines/excel/excel-to-pdf-engines";
import { pptToPdfEngine } from "@/engines/powerpoint/pptx-to-pdf-engine";
import type { EngineContext } from "@/types/engine";

const noopCtx: EngineContext = {
  onProgress: () => undefined,
  signal: new AbortController().signal,
};

function toFile(bytes: Uint8Array, name: string, mime: string): File {
  const ab = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
  return new File([ab], name, { type: mime });
}

async function makeStructuredPdfFixture(): Promise<File> {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595, 842]);

  page.drawText("Quarterly Financial Summary", {
    x: 50,
    y: 780,
    size: 20,
    font: bold,
  });
  page.drawText("This report summarizes regional revenue metrics.", {
    x: 50,
    y: 745,
    size: 11,
    font: regular,
  });
  // Two-column aligned table
  page.drawText("Region", { x: 50, y: 700, size: 11, font: bold });
  page.drawText("Revenue", { x: 260, y: 700, size: 11, font: bold });
  page.drawText("North America", { x: 50, y: 680, size: 11, font: regular });
  page.drawText("125000", { x: 260, y: 680, size: 11, font: regular });
  page.drawText("Europe", { x: 50, y: 660, size: 11, font: regular });
  page.drawText("98000", { x: 260, y: 660, size: 11, font: regular });

  const bytes = await doc.save();
  return toFile(bytes, "quarterly-summary.pdf", "application/pdf");
}

describe("Phase 4 Office & Document Conversions", () => {
  it("converts PDF to editable DOCX, XLSX, PPTX, TXT, HTML, RTF, MD, CSV, and PDF/A", async () => {
    const pdfFile = await makeStructuredPdfFixture();

    // PDF -> DOCX -> Word back to PDF
    const docxRes = await pdfToWordEngine.process([pdfFile], {}, noopCtx);
    const docxBytes = docxRes.files[0].bytes;
    const mammothText = await mammoth.extractRawText({
      buffer: Buffer.from(docxBytes),
    });
    expect(mammothText.value).toContain("Quarterly Financial Summary");
    expect(mammothText.value).toContain("North America");

    const wordToPdfRes = await wordToPdfEngine.process(
      [
        toFile(
          docxBytes,
          "roundtrip.docx",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        ),
      ],
      { paperSize: "A4" },
      noopCtx
    );
    expect((await PDFDocument.load(wordToPdfRes.files[0].bytes)).getPageCount()).toBeGreaterThanOrEqual(1);

    // PDF -> XLSX -> Excel back to PDF
    const xlsxRes = await pdfToExcelEngine.process([pdfFile], {}, noopCtx);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(
      xlsxRes.files[0].bytes.buffer.slice(
        xlsxRes.files[0].bytes.byteOffset,
        xlsxRes.files[0].bytes.byteOffset + xlsxRes.files[0].bytes.byteLength
      ) as ArrayBuffer
    );
    expect(wb.worksheets.length).toBe(1);
    const sheetText = JSON.stringify(wb.worksheets[0].getSheetValues());
    expect(sheetText).toContain("North America");
    expect(sheetText).toContain("125000");

    const excelToPdfRes = await excelToPdfEngine.process(
      [
        toFile(
          xlsxRes.files[0].bytes,
          "roundtrip.xlsx",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        ),
      ],
      {},
      noopCtx
    );
    expect((await PDFDocument.load(excelToPdfRes.files[0].bytes)).getPageCount()).toBeGreaterThanOrEqual(1);

    // PDF -> PPTX -> PPTX back to PDF
    const pptxRes = await pdfToPptxEngine.process([pdfFile], {}, noopCtx);
    const pptZip = await JSZip.loadAsync(pptxRes.files[0].bytes);
    const slide1Xml = await pptZip.file("ppt/slides/slide1.xml")!.async("string");
    expect(slide1Xml).toContain("Quarterly Financial Summary");

    const pptToPdfRes = await pptToPdfEngine.process(
      [
        toFile(
          pptxRes.files[0].bytes,
          "roundtrip.pptx",
          "application/vnd.openxmlformats-officedocument.presentationml.presentation"
        ),
      ],
      {},
      noopCtx
    );
    expect((await PDFDocument.load(pptToPdfRes.files[0].bytes)).getPageCount()).toBe(1);

    // TXT, HTML, RTF, MD, CSV, PDF/A
    const txtRes = await pdfToTxtEngine.process([pdfFile], {}, noopCtx);
    expect(txtRes.extraTextOutput).toContain("Quarterly Financial Summary");

    const htmlRes = await pdfToHtmlEngine.process([pdfFile], {}, noopCtx);
    expect(new TextDecoder().decode(htmlRes.files[0].bytes)).toContain("<h1>");

    const rtfRes = await pdfToRtfEngine.process([pdfFile], {}, noopCtx);
    expect(new TextDecoder().decode(rtfRes.files[0].bytes)).toContain("{\\rtf1");

    const mdRes = await pdfToMarkdownEngine.process([pdfFile], {}, noopCtx);
    expect(mdRes.extraTextOutput).toContain("# Quarterly Financial Summary");

    const csvRes = await pdfToCsvEngine.process([pdfFile], {}, noopCtx);
    expect(csvRes.extraTextOutput).toContain("North America,125000");

    const pdfaRes = await pdfToPdfAEngine.process(
      [pdfFile],
      { conformance: "2b" },
      noopCtx
    );
    expect((await PDFDocument.load(pdfaRes.files[0].bytes)).getPageCount()).toBe(1);
  });

  it("converts TXT, HTML, RTF, CSV, and DRM-free EPUB to valid PDFs", async () => {
    const txtFile = new File(["# Title\n\nParagraph content here."], "note.txt", {
      type: "text/plain",
    });
    expect(
      (await PDFDocument.load((await txtToPdfEngine.process([txtFile], {}, noopCtx)).files[0].bytes)).getPageCount()
    ).toBe(1);

    const htmlFile = new File(
      ["<html><body><h1>Hello</h1><p>World</p><script>alert(1)</script></body></html>"],
      "page.html",
      { type: "text/html" }
    );
    expect(
      (await PDFDocument.load((await htmlToPdfEngine.process([htmlFile], {}, noopCtx)).files[0].bytes)).getPageCount()
    ).toBe(1);

    const rtfFile = new File(
      ["{\\rtf1\\ansi{\\b Bold Heading}\\par Normal paragraph text.\\par}"],
      "doc.rtf",
      { type: "application/rtf" }
    );
    expect(
      (await PDFDocument.load((await rtfToPdfEngine.process([rtfFile], {}, noopCtx)).files[0].bytes)).getPageCount()
    ).toBe(1);

    const csvFile = new File(["Name,Score\nAlice,95\nBob,88"], "scores.csv", {
      type: "text/csv",
    });
    expect(
      (await PDFDocument.load((await csvToPdfEngine.process([csvFile], {}, noopCtx)).files[0].bytes)).getPageCount()
    ).toBe(1);

    // Build minimal valid DRM-free EPUB archive
    const epubZip = new JSZip();
    epubZip.file(
      "META-INF/container.xml",
      '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'
    );
    epubZip.file(
      "OEBPS/content.opf",
      '<package><manifest><item id="ch1" href="ch1.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="ch1"/></spine></package>'
    );
    epubZip.file(
      "OEBPS/ch1.xhtml",
      "<html><body><h1>Chapter One</h1><p>Offline EPUB reading copy.</p></body></html>"
    );
    const epubBytes = await epubZip.generateAsync({ type: "uint8array" });
    const epubFile = toFile(epubBytes, "book.epub", "application/epub+zip");
    const epubRes = await epubToPdfEngine.process([epubFile], {}, noopCtx);
    expect((await PDFDocument.load(epubRes.files[0].bytes)).getPageCount()).toBe(1);
  });
});
