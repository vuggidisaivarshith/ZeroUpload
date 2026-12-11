import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import zlib from "node:zlib";
import {
  parsePageRangesToZeroBased,
  parseSplitGroups,
} from "@/lib/page-ranges";
import {
  assertSafeZipMetrics,
  detectSignatureFromBytes,
  sanitizeFilename,
  validateUploadedFile,
} from "@/lib/file-validation";
import {
  addBlankPagesEngine,
  cropPdfEngine,
  deletePagesEngine,
  duplicatePagesEngine,
  extractPagesEngine,
  insertPagesEngine,
  mergePdfEngine,
  organizePdfEngine,
  reorderPagesEngine,
  replacePagesEngine,
  reversePdfEngine,
  rotatePdfEngine,
  splitPdfEngine,
} from "@/engines/pdf/organize-engines";
import {
  addPageNumbersEngine,
  addWatermarkEngine,
  headersFootersEngine,
} from "@/engines/pdf/stamp-engines";
import { pngToPdfEngine } from "@/engines/images/image-pdf-engines";
import type { EngineContext } from "@/types/engine";

const noopCtx: EngineContext = {
  onProgress: () => undefined,
  signal: new AbortController().signal,
};

async function makePdfFile(name: string, pageCount: number): Promise<File> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < pageCount; i++) {
    const page = doc.addPage([400, 600]);
    page.drawText(`${name} - Page ${i + 1}`, { x: 40, y: 540, size: 16, font });
  }
  const bytes = await doc.save();
  const ab = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
  return new File([ab], name, { type: "application/pdf" });
}

function makeTinyPngFile(name: string): File {
  // Valid 2x2 RGBA PNG built deterministically via Node zlib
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

  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  return new File([png], name, { type: "image/png" });
}

describe("Validation & Page Ranges", () => {
  it("parses custom page ranges, odd/even, and rejects out-of-bounds", () => {
    expect(parsePageRangesToZeroBased("1-3, 5", 6)).toEqual([0, 1, 2, 4]);
    expect(parsePageRangesToZeroBased("odd", 5)).toEqual([0, 2, 4]);
    expect(parsePageRangesToZeroBased("even", 5)).toEqual([1, 3]);
    expect(parseSplitGroups("1-2, 3-4", 4)).toEqual([
      [0, 1],
      [2, 3],
    ]);
    expect(() => parsePageRangesToZeroBased("9", 4)).toThrow(/out of range/i);
  });

  it("sanitizes filenames and enforces ZIP limits", () => {
    expect(sanitizeFilename("../../evil<script>.pdf")).toBe(
      "evil_script_.pdf"
    );
    expect(() => assertSafeZipMetrics(5000, 1000)).toThrow(/too many entries/i);
    expect(() => assertSafeZipMetrics(10, 900 * 1024 * 1024)).toThrow(
      /safety limit/i
    );
  });

  it("validates magic bytes on PDF vs fake renamed files", async () => {
    const pdf = await makePdfFile("valid.pdf", 1);
    const ok = await validateUploadedFile(pdf, ["pdf"], 10);
    expect(ok.valid).toBe(true);
    expect(ok.signature).toBe("pdf");

    const fakePdf = new File([new Uint8Array([1, 2, 3, 4, 5])], "fake.pdf", {
      type: "application/pdf",
    });
    const bad = await validateUploadedFile(fakePdf, ["pdf"], 10);
    expect(bad.valid).toBe(false);
    expect(detectSignatureFromBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("png");
  });
});

describe("Phase 2 Core PDF Organization Engines", () => {
  it("merges multiple PDFs preserving total page count", async () => {
    const f1 = await makePdfFile("a.pdf", 2);
    const f2 = await makePdfFile("b.pdf", 3);
    const res = await mergePdfEngine.process([f1, f2], {}, noopCtx);
    expect(res.files).toHaveLength(1);
    const loaded = await PDFDocument.load(res.files[0].bytes);
    expect(loaded.getPageCount()).toBe(5);
  });

  it("splits PDFs by every-page, interval, and custom ranges", async () => {
    const f = await makePdfFile("doc.pdf", 5);
    const single = await splitPdfEngine.process(
      [f],
      { mode: "every-page" },
      noopCtx
    );
    expect(single.files).toHaveLength(5);

    const byRange = await splitPdfEngine.process(
      [f],
      { mode: "ranges", ranges: "1-2, 3-5" },
      noopCtx
    );
    expect(byRange.files).toHaveLength(2);
    expect((await PDFDocument.load(byRange.files[0].bytes)).getPageCount()).toBe(2);
    expect((await PDFDocument.load(byRange.files[1].bytes)).getPageCount()).toBe(3);
  });

  it("extracts, deletes, reorders, reverses, rotates, duplicates, crops, inserts, replaces, and adds blank pages", async () => {
    const f1 = await makePdfFile("main.pdf", 4);
    const f2 = await makePdfFile("extra.pdf", 2);

    const extracted = await extractPagesEngine.process(
      [f1],
      { ranges: "2, 4" },
      noopCtx
    );
    expect((await PDFDocument.load(extracted.files[0].bytes)).getPageCount()).toBe(2);

    const deleted = await deletePagesEngine.process(
      [f1],
      { ranges: "1, 3" },
      noopCtx
    );
    expect((await PDFDocument.load(deleted.files[0].bytes)).getPageCount()).toBe(2);

    const reordered = await reorderPagesEngine.process(
      [f1],
      { orderIndices: [3, 2, 1, 0] },
      noopCtx
    );
    expect((await PDFDocument.load(reordered.files[0].bytes)).getPageCount()).toBe(4);

    const reversed = await reversePdfEngine.process([f1], {}, noopCtx);
    expect((await PDFDocument.load(reversed.files[0].bytes)).getPageCount()).toBe(4);

    const rotated = await rotatePdfEngine.process(
      [f1],
      { angle: 90, ranges: "1-2" },
      noopCtx
    );
    const rotDoc = await PDFDocument.load(rotated.files[0].bytes);
    expect(rotDoc.getPage(0).getRotation().angle).toBe(90);
    expect(rotDoc.getPage(2).getRotation().angle).toBe(0);

    const organized = await organizePdfEngine.process(
      [f1, f2],
      {
        plan: [
          { fileIndex: 0, pageIndex: 0, rotationDelta: 90 },
          { fileIndex: 1, pageIndex: 1, rotationDelta: 0 },
        ],
      },
      noopCtx
    );
    const orgDoc = await PDFDocument.load(organized.files[0].bytes);
    expect(orgDoc.getPageCount()).toBe(2);
    expect(orgDoc.getPage(0).getRotation().angle).toBe(90);

    const dup = await duplicatePagesEngine.process(
      [f1],
      { ranges: "2", copies: 2, placement: "inline" },
      noopCtx
    );
    expect((await PDFDocument.load(dup.files[0].bytes)).getPageCount()).toBe(6);

    const cropped = await cropPdfEngine.process(
      [f1],
      { top: 20, right: 20, bottom: 20, left: 20, ranges: "all" },
      noopCtx
    );
    const cropBox = (await PDFDocument.load(cropped.files[0].bytes))
      .getPage(0)
      .getCropBox();
    expect(Math.round(cropBox.width)).toBe(360);
    expect(Math.round(cropBox.height)).toBe(560);

    const inserted = await insertPagesEngine.process(
      [f1, f2],
      { afterPage: 2, insertRanges: "all" },
      noopCtx
    );
    expect((await PDFDocument.load(inserted.files[0].bytes)).getPageCount()).toBe(6);

    const replaced = await replacePagesEngine.process(
      [f1, f2],
      { targetPages: "2", replacementRanges: "1-2" },
      noopCtx
    );
    expect((await PDFDocument.load(replaced.files[0].bytes)).getPageCount()).toBe(5);

    const blanked = await addBlankPagesEngine.process(
      [f1],
      { position: "start", count: 2, paperSize: "A4" },
      noopCtx
    );
    expect((await PDFDocument.load(blanked.files[0].bytes)).getPageCount()).toBe(6);
  });

  it("stamps watermarks, page numbers, and headers/footers", async () => {
    const f = await makePdfFile("stamp.pdf", 3);
    const wm = await addWatermarkEngine.process(
      [f],
      { text: "DRAFT", opacity: 0.3 },
      noopCtx
    );
    expect((await PDFDocument.load(wm.files[0].bytes)).getPageCount()).toBe(3);

    const num = await addPageNumbersEngine.process(
      [f],
      { position: "bottom-center", skipFirst: true },
      noopCtx
    );
    expect((await PDFDocument.load(num.files[0].bytes)).getPageCount()).toBe(3);

    const hf = await headersFootersEngine.process(
      [f],
      { headerLeft: "Confidential", footerRight: "{{page}}/{{pages}}" },
      noopCtx
    );
    expect((await PDFDocument.load(hf.files[0].bytes)).getPageCount()).toBe(3);
  });

  it("converts PNG images to PDF with custom paper size", async () => {
    const png1 = makeTinyPngFile("a.png");
    const png2 = makeTinyPngFile("b.png");
    const res = await pngToPdfEngine.process(
      [png1, png2],
      { paperSize: "A4", orientation: "portrait", addPageNumbers: true },
      noopCtx
    );
    const doc = await PDFDocument.load(res.files[0].bytes);
    expect(doc.getPageCount()).toBe(2);
  });
});
