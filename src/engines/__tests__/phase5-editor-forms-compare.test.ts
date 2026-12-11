import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import { pdfEditorEngine } from "@/engines/editor/pdf-editor-engine";
import {
  inspectPdfFormFields,
  pdfFormsEngine,
} from "@/engines/editor/pdf-forms-engine";
import { comparePdfEngine } from "@/engines/pdf/compare-engine";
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

async function makeSimplePdf(text: string): Promise<File> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595, 842]);
  page.drawText(text, { x: 50, y: 760, size: 14, font });
  return toFile(await doc.save(), "fixture.pdf");
}

describe("Phase 5 Editor, Forms & Compare Engines", () => {
  it("burns text, shapes, arrows, highlights, comments, and drawings onto PDF", async () => {
    const file = await makeSimplePdf("Editable Base Page");
    const res = await pdfEditorEngine.process(
      [file],
      {
        annotations: [
          { id: "1", pageNumber: 1, type: "text", x: 0.1, y: 0.2, text: "Approved", fontSize: 16 },
          { id: "2", pageNumber: 1, type: "highlight", x: 0.1, y: 0.3, width: 0.3, height: 0.04 },
          { id: "3", pageNumber: 1, type: "rect", x: 0.2, y: 0.4, width: 0.2, height: 0.1 },
          { id: "4", pageNumber: 1, type: "ellipse", x: 0.5, y: 0.4, width: 0.15, height: 0.1 },
          { id: "5", pageNumber: 1, type: "arrow", x: 0.1, y: 0.6, x2: 0.4, y2: 0.65 },
          { id: "6", pageNumber: 1, type: "comment", x: 0.2, y: 0.75, text: "Check clause 4" },
          { id: "7", pageNumber: 1, type: "draw", x: 0.1, y: 0.8, points: [{ x: 0.1, y: 0.8 }, { x: 0.2, y: 0.82 }] },
        ],
      },
      noopCtx
    );
    const outDoc = await PDFDocument.load(res.files[0].bytes);
    expect(outDoc.getPageCount()).toBe(1);
  });

  it("creates, inspects, fills, and flattens AcroForm fields", async () => {
    const base = await makeSimplePdf("Application Form");
    const created = await pdfFormsEngine.process(
      [base],
      {
        newFields: [
          {
            name: "ApplicantName",
            kind: "text",
            pageNumber: 1,
            x: 0.1,
            y: 0.2,
            width: 0.4,
            height: 0.05,
          },
          {
            name: "AgreeTerms",
            kind: "checkbox",
            pageNumber: 1,
            x: 0.1,
            y: 0.3,
            width: 0.04,
            height: 0.04,
          },
        ],
      },
      noopCtx
    );

    const detected = await inspectPdfFormFields(
      created.files[0].bytes,
      "created-form.pdf"
    );
    expect(detected.map((f) => f.name)).toEqual([
      "ApplicantName",
      "AgreeTerms",
    ]);

    const filledFile = toFile(created.files[0].bytes, "created-form.pdf");
    const filled = await pdfFormsEngine.process(
      [filledFile],
      {
        fieldValues: { ApplicantName: "Jane Doe", AgreeTerms: true },
        flatten: false,
      },
      noopCtx
    );
    const afterFill = await inspectPdfFormFields(
      filled.files[0].bytes,
      "filled.pdf"
    );
    expect(afterFill[0].value).toBe("Jane Doe");
    expect(afterFill[1].value).toBe(true);
  });

  it("compares two PDFs and detects added/removed lines", async () => {
    const f1 = await makeSimplePdf("Original clause one.\nShared line.");
    const f2 = await makeSimplePdf("Revised clause one.\nShared line.\nAdded clause two.");
    const diffRes = await comparePdfEngine.process([f1, f2], {}, noopCtx);
    const json = diffRes.extraJsonOutput as {
      addedLines: number;
      removedLines: number;
    };
    expect(json.addedLines).toBeGreaterThan(0);
    expect(json.removedLines).toBeGreaterThan(0);
  });
});
