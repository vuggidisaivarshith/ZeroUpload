import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import ExcelJS from "exceljs";
import {
  extractTablesEngine,
  extractTextEngine,
} from "@/engines/pdf/extract-engines";
import {
  summarizePdfEngine,
  translatePdfEngine,
} from "@/engines/additional/additional-engines";
import type { EngineContext } from "@/types/engine";

const noopCtx: EngineContext = {
  onProgress: () => undefined,
  signal: new AbortController().signal,
};

function toFile(bytes: Uint8Array, name: string): File {
  const ab = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
  return new File([ab], name, { type: "application/pdf" });
}

async function makeDocumentPdf(): Promise<File> {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const p = doc.addPage([595, 842]);

  p.drawText("Annual Privacy Engineering Report", {
    x: 50,
    y: 780,
    size: 18,
    font: bold,
  });
  p.drawText(
    "Local browser processing keeps sensitive customer contracts completely private. " +
      "Offline workers process documents without sending data to cloud servers. " +
      "Structured extraction detects tabular budgets accurately across multiple pages. " +
      "Encrypted files require an authorized password before reading any content.",
    { x: 50, y: 740, size: 11, font: reg, maxWidth: 480 }
  );

  p.drawText("Department", { x: 50, y: 650, size: 11, font: bold });
  p.drawText("Allocation", { x: 260, y: 650, size: 11, font: bold });
  p.drawText("Security", { x: 50, y: 630, size: 11, font: reg });
  p.drawText("45000", { x: 260, y: 630, size: 11, font: reg });
  p.drawText("Offline", { x: 50, y: 610, size: 11, font: reg });
  p.drawText("32000", { x: 260, y: 610, size: 11, font: reg });

  return toFile(await doc.save(), "privacy-report.pdf");
}

describe("Phase 6 Extraction, Summarization & Local Translation Gate", () => {
  it("extracts text and tabular spreadsheets from PDF", async () => {
    const file = await makeDocumentPdf();
    const txtRes = await extractTextEngine.process([file], {}, noopCtx);
    expect(txtRes.extraTextOutput).toContain("Annual Privacy Engineering Report");

    const tblCsv = await extractTablesEngine.process(
      [file],
      { format: "csv" },
      noopCtx
    );
    expect(tblCsv.extraTextOutput).toContain("Security,45000");

    const tblXlsx = await extractTablesEngine.process(
      [file],
      { format: "xlsx" },
      noopCtx
    );
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(
      tblXlsx.files[0].bytes.buffer.slice(
        tblXlsx.files[0].bytes.byteOffset,
        tblXlsx.files[0].bytes.byteOffset + tblXlsx.files[0].bytes.byteLength
      ) as ArrayBuffer
    );
    expect(wb.worksheets.length).toBe(1);
  });

  it("summarizes PDF locally using extractive scoring", async () => {
    const file = await makeDocumentPdf();
    const sumRes = await summarizePdfEngine.process(
      [file],
      { sentenceCount: 3 },
      noopCtx
    );
    expect(sumRes.extraTextOutput).toContain("Local Extractive Summary");
    expect(sumRes.extraTextOutput).toContain("Local browser processing");
  });

  it("refuses cloud translation and clearly states when on-device translator is unavailable", async () => {
    const file = await makeDocumentPdf();
    await expect(
      translatePdfEngine.process([file], { targetLang: "es" }, noopCtx)
    ).rejects.toThrow(/on-device translation model is unavailable/i);
  });
});
