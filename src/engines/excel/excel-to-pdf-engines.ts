import type { DocumentEngine } from "@/types/engine";
import { sanitizeFilename, withExtension } from "@/lib/file-validation";
import {
  typesetBlocksToPdf,
  type LayoutBlock,
  type TypesetOptions,
} from "../pdf/pdf-typesetter";

function formatExcelCellValue(val: unknown): {
  text: string;
  uncachedFormula?: boolean;
} {
  if (val === null || val === undefined) return { text: "" };
  if (val instanceof Date) return { text: val.toISOString().slice(0, 10) };
  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    if ("error" in obj && typeof obj.error === "string") {
      return { text: obj.error };
    }
    if ("result" in obj && obj.result !== undefined) {
      return formatExcelCellValue(obj.result);
    }
    if ("formula" in obj && typeof obj.formula === "string") {
      return { text: `=${obj.formula}`, uncachedFormula: true };
    }
    if ("sharedFormula" in obj && typeof obj.sharedFormula === "string") {
      return { text: `=${obj.sharedFormula}`, uncachedFormula: true };
    }
    if ("text" in obj && typeof obj.text === "string") {
      return { text: obj.text };
    }
    if ("hyperlink" in obj && typeof obj.hyperlink === "string") {
      return { text: String(obj.text ?? obj.hyperlink) };
    }
    if ("richText" in obj && Array.isArray(obj.richText)) {
      return {
        text: obj.richText
          .map((r) => (typeof r?.text === "string" ? r.text : ""))
          .join(""),
      };
    }
    return { text: "" };
  }
  return { text: String(val) };
}

export const excelToPdfEngine: DocumentEngine<TypesetOptions> = {
  id: "excel-to-pdf",
  async validateInput(files) {
    if (!files.length) throw new Error("Select an .xlsx Excel workbook.");
    for (const f of files) {
      if (!f.name.toLowerCase().endsWith(".xlsx")) {
        throw new Error(
          `"${sanitizeFilename(f.name)}" is not an .xlsx workbook.`
        );
      }
    }
  },
  async process(files, options, ctx) {
    const started = performance.now();
    const ExcelJS = await import("exceljs");
    const outFiles = [];
    let totalOrig = 0;
    let totalProc = 0;
    let totalPages = 0;
    let hasUncachedFormulas = false;

    for (let fIdx = 0; fIdx < files.length; fIdx++) {
      const file = files[fIdx];
      totalOrig += file.size;
      ctx.onProgress({
        stage: "PROCESSING",
        percent: 30 + Math.round(((fIdx + 0.5) / files.length) * 55),
        message: `Rendering worksheets from "${file.name}"...`,
      });

      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(await file.arrayBuffer());

      const blocks: LayoutBlock[] = [];
      wb.eachSheet((sheet, sheetId) => {
        if (sheetId > 1 && blocks.length > 0) {
          blocks.push({ kind: "page-break" });
        }
        const rows: string[][] = [];
        let maxCols = 1;
        sheet.eachRow({ includeEmpty: false }, (row) => {
          const vals: string[] = [];
          const colLimit = Math.max(1, row.cellCount);
          for (let c = 1; c <= colLimit; c++) {
            const formatted = formatExcelCellValue(row.getCell(c).value);
            if (formatted.uncachedFormula) hasUncachedFormulas = true;
            vals.push(formatted.text);
          }
          maxCols = Math.max(maxCols, vals.length);
          rows.push(vals);
        });

        const normalized = rows.map((r) =>
          Array.from({ length: maxCols }, (_, idx) => r[idx] ?? "")
        );

        if (normalized.length > 0) {
          blocks.push({
            kind: "table",
            title: `Worksheet: ${sheet.name}`,
            rows: normalized,
          });
        } else {
          blocks.push({
            kind: "paragraph",
            text: `Worksheet: ${sheet.name} (Empty)`,
          });
        }
      });

      if (blocks.length === 0) {
        blocks.push({ kind: "paragraph", text: "(Empty Excel workbook)" });
      }

      const { bytes, pageCount } = await typesetBlocksToPdf(blocks, {
        orientation: "landscape",
        ...options,
      });
      totalProc += bytes.byteLength;
      totalPages += pageCount;

      outFiles.push({
        name: withExtension(file.name, ".pdf"),
        mimeType: "application/pdf",
        bytes,
        pageCount,
      });
    }

    return {
      files: outFiles,
      summary: `Converted ${files.length} Excel workbook(s) into ${totalPages} PDF page(s).`,
      warnings: [
        "Renders cell values, cached formula results, and multi-sheet tables. Live Excel charts and VBA macros are not rendered natively.",
        ...(hasUncachedFormulas
          ? [
              "One or more formula cells had no cached result in the workbook and are displayed as their formula expression (=...).",
            ]
          : []),
      ],
      stats: {
        originalBytes: totalOrig,
        processedBytes: totalProc,
        durationMs: performance.now() - started,
        pagesProcessed: totalPages,
      },
    };
  },
};

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (inQuotes) {
      if (ch === '"' && csvText[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\r") {
      // skip
    } else if (ch === "\n") {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

export const csvToPdfEngine: DocumentEngine<TypesetOptions> = {
  id: "csv-to-pdf",
  async validateInput(files) {
    if (!files.length) throw new Error("Select a .csv file.");
  },
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    ctx.onProgress({
      stage: "PROCESSING",
      percent: 55,
      message: `Formatting CSV table from "${file.name}"...`,
    });

    const text = await file.text();
    const rows = parseCsvRows(text);
    if (rows.length === 0) {
      throw new Error(`No CSV data rows found in "${sanitizeFilename(file.name)}".`);
    }
    const blocks: LayoutBlock[] = [{ kind: "table", title: file.name, rows }];

    const { bytes, pageCount } = await typesetBlocksToPdf(blocks, {
      orientation: "landscape",
      ...options,
    });

    return {
      files: [
        {
          name: withExtension(file.name, ".pdf"),
          mimeType: "application/pdf",
          bytes,
          pageCount,
        },
      ],
      summary: `Formatted ${rows.length} CSV row(s) into ${pageCount} PDF page(s).`,
      stats: {
        originalBytes: file.size,
        processedBytes: bytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: pageCount,
      },
    };
  },
};
