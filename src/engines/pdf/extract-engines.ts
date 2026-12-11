import type { DocumentEngine, EngineOutputFile } from "@/types/engine";
import { withExtension } from "@/lib/file-validation";
import { analyzePdfLayout } from "./pdf-layout-analyzer";
import {
  loadPdfDocument,
  readFileAsUint8Array,
  validateSingleOrMultiPdf,
} from "./pdf-shared";

export const extractTextEngine: DocumentEngine<Record<string, unknown>> = {
  id: "extract-text",
  validateInput: validateSingleOrMultiPdf,
  async process(files, _options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    await loadPdfDocument(bytes, file.name);

    const analysis = await analyzePdfLayout(bytes, {
      onPage: (p, t) =>
        ctx.onProgress({
          stage: "PROCESSING",
          percent: 25 + Math.round((p / t) * 65),
          message: `Extracting text from page ${p} of ${t}...`,
        }),
      signal: ctx.signal,
    });

    const text = analysis.pages
      .map((p) => `--- Page ${p.pageNumber} ---\n${p.plainText}`)
      .join("\n\n");
    const outBytes = new TextEncoder().encode(text);

    return {
      files: [
        {
          name: withExtension(file.name, "-text.txt"),
          mimeType: "text/plain;charset=utf-8",
          bytes: outBytes,
          pageCount: analysis.pageCount,
        },
      ],
      summary: `Extracted ${analysis.totalCharacters} character(s) from ${analysis.pageCount} page(s).`,
      warnings: analysis.isLikelyScanned
        ? ["Almost no selectable text found — use OCR PDF for scanned pages."]
        : undefined,
      extraTextOutput: text,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: analysis.pageCount,
      },
    };
  },
};

export const extractImagesEngine: DocumentEngine<Record<string, unknown>> = {
  id: "extract-images",
  validateInput: validateSingleOrMultiPdf,
  async process(files, _options, ctx) {
    if (typeof document === "undefined") {
      throw new Error(
        "Extracting embedded PDF images requires a browser Canvas context."
      );
    }
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    await loadPdfDocument(bytes, file.name);

    const analysis = await analyzePdfLayout(bytes, {
      extractImages: true,
      onPage: (p, t) =>
        ctx.onProgress({
          stage: "PROCESSING",
          percent: 25 + Math.round((p / t) * 65),
          message: `Scanning page ${p} of ${t} for embedded images...`,
        }),
      signal: ctx.signal,
    });

    const outFiles: EngineOutputFile[] = [];
    const stem = withExtension(file.name, "").replace(/\.$/, "");
    let imgCounter = 0;

    for (const page of analysis.pages) {
      for (const img of page.images) {
        imgCounter++;
        outFiles.push({
          name: `${stem}-p${page.pageNumber}-img${imgCounter}.png`,
          mimeType: "image/png",
          bytes: img.pngBytes,
          width: img.width,
          height: img.height,
        });
      }
    }

    if (outFiles.length === 0) {
      throw new Error(
        "No embedded raster image objects were found in this PDF. To export full pages including vector graphics, use PDF to PNG."
      );
    }

    return {
      files: outFiles,
      summary: `Extracted ${outFiles.length} embedded raster image(s) from ${analysis.pageCount} page(s).`,
      stats: {
        originalBytes: file.size,
        processedBytes: outFiles.reduce((s, f) => s + f.bytes.byteLength, 0),
        durationMs: performance.now() - started,
        pagesProcessed: analysis.pageCount,
      },
    };
  },
};

export const extractTablesEngine: DocumentEngine<{ format?: "xlsx" | "csv" }> = {
  id: "extract-tables",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    await loadPdfDocument(bytes, file.name);

    const analysis = await analyzePdfLayout(bytes, {
      onPage: (p, t) =>
        ctx.onProgress({
          stage: "PROCESSING",
          percent: 25 + Math.round((p / t) * 60),
          message: `Detecting tables on page ${p} of ${t}...`,
        }),
      signal: ctx.signal,
    });

    const allTables = analysis.pages.flatMap((p) =>
      p.tableRows.length > 0 ? [{ page: p.pageNumber, rows: p.tableRows }] : []
    );

    if (allTables.length === 0) {
      throw new Error(
        "No multi-column table structures were detected in this PDF."
      );
    }

    const format = options.format ?? "xlsx";
    if (format === "csv") {
      const csv = allTables
        .flatMap((t) => t.rows)
        .map((row) =>
          row
            .map((cell) =>
              /[",]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell
            )
            .join(",")
        )
        .join("\r\n");
      const csvBytes = new TextEncoder().encode(csv);
      return {
        files: [
          {
            name: withExtension(file.name, "-tables.csv"),
            mimeType: "text/csv;charset=utf-8",
            bytes: csvBytes,
          },
        ],
        summary: `Extracted ${allTables.length} page table(s) into CSV.`,
        extraTextOutput: csv,
        stats: {
          originalBytes: file.size,
          processedBytes: csvBytes.byteLength,
          durationMs: performance.now() - started,
          pagesProcessed: analysis.pageCount,
        },
      };
    }

    const ExcelJS = await import("exceljs");
    const wb = new ExcelJS.Workbook();
    for (const tbl of allTables) {
      const ws = wb.addWorksheet(`Page ${tbl.page}`);
      tbl.rows.forEach((r, idx) => {
        const er = ws.addRow(r);
        if (idx === 0) er.font = { bold: true };
      });
    }
    const buf = new Uint8Array(await wb.xlsx.writeBuffer());
    return {
      files: [
        {
          name: withExtension(file.name, "-tables.xlsx"),
          mimeType:
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          bytes: buf,
        },
      ],
      summary: `Extracted ${allTables.length} page table(s) into Excel (.xlsx).`,
      stats: {
        originalBytes: file.size,
        processedBytes: buf.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: analysis.pageCount,
      },
    };
  },
};
