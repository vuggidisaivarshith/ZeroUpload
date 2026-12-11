import type { DocumentEngine } from "@/types/engine";
import { sanitizeFilename } from "@/lib/file-validation";
import { analyzePdfLayout } from "./pdf-layout-analyzer";
import {
  loadPdfDocument,
  readFileAsUint8Array,
  validateSingleOrMultiPdf,
} from "./pdf-shared";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export const comparePdfEngine: DocumentEngine<Record<string, unknown>> = {
  id: "compare-pdf",
  async validateInput(files) {
    await validateSingleOrMultiPdf(files);
    if (files.length < 2) {
      throw new Error(
        "Select 2 PDF files to compare (Original first, Revised second)."
      );
    }
  },
  async process(files, _options, ctx) {
    const started = performance.now();
    const [fileA, fileB] = files;
    const bytesA = await readFileAsUint8Array(fileA);
    const bytesB = await readFileAsUint8Array(fileB);

    await loadPdfDocument(bytesA, fileA.name);
    await loadPdfDocument(bytesB, fileB.name);

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 40,
      message: `Extracting text from "${sanitizeFilename(fileA.name)}"...`,
    });
    const docA = await analyzePdfLayout(bytesA, { signal: ctx.signal });

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 70,
      message: `Extracting text from "${sanitizeFilename(fileB.name)}"...`,
    });
    const docB = await analyzePdfLayout(bytesB, { signal: ctx.signal });

    const { diffLines } = await import("diff");
    const textA = docA.pages
      .map((p) => `[Page ${p.pageNumber}]\n${p.plainText}`)
      .join("\n\n");
    const textB = docB.pages
      .map((p) => `[Page ${p.pageNumber}]\n${p.plainText}`)
      .join("\n\n");

    const changes = diffLines(textA, textB);

    let addedLines = 0;
    let removedLines = 0;
    const plainLines: string[] = [];
    const htmlRows: string[] = [];

    for (const part of changes) {
      const lineCount = part.value.split("\n").filter(Boolean).length;
      if (part.added) {
        addedLines += lineCount;
        plainLines.push(`+ ${part.value.trimEnd()}`);
        htmlRows.push(
          `<div class="added"><span class="tag">+ ADDED</span><pre>${escapeHtml(part.value)}</pre></div>`
        );
      } else if (part.removed) {
        removedLines += lineCount;
        plainLines.push(`- ${part.value.trimEnd()}`);
        htmlRows.push(
          `<div class="removed"><span class="tag">- REMOVED</span><pre>${escapeHtml(part.value)}</pre></div>`
        );
      } else {
        plainLines.push(`  ${part.value.trimEnd()}`);
        htmlRows.push(
          `<div class="unchanged"><pre>${escapeHtml(part.value)}</pre></div>`
        );
      }
    }

    const htmlReport = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>PDF Comparison Report</title>
<style>
  body { font-family: system-ui, sans-serif; max-width: 960px; margin: 2rem auto; padding: 0 1rem; color: #0f172a; }
  .meta { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 1rem; margin-bottom: 1.5rem; }
  .added { background: #ecfdf5; border-left: 4px solid #10b981; padding: 0.4rem 0.75rem; margin: 0.35rem 0; }
  .removed { background: #fef2f2; border-left: 4px solid #ef4444; padding: 0.4rem 0.75rem; margin: 0.35rem 0; }
  .unchanged { padding: 0.25rem 0.75rem; color: #475569; }
  .tag { font-size: 11px; font-weight: 700; display: inline-block; margin-bottom: 0.2rem; }
  pre { margin: 0; white-space: pre-wrap; font-family: ui-monospace, monospace; font-size: 12px; }
</style>
</head>
<body>
  <h1>PDF Comparison Report</h1>
  <div class="meta">
    <p><strong>Original:</strong> ${escapeHtml(fileA.name)} (${docA.pageCount} pages)</p>
    <p><strong>Revised:</strong> ${escapeHtml(fileB.name)} (${docB.pageCount} pages)</p>
    <p><strong>Summary:</strong> +${addedLines} added line(s), -${removedLines} removed line(s)</p>
  </div>
  ${htmlRows.join("\n")}
</body>
</html>`;

    const htmlBytes = new TextEncoder().encode(htmlReport);
    const plainPreview = [
      `Original: ${fileA.name} (${docA.pageCount} pages)`,
      `Revised:  ${fileB.name} (${docB.pageCount} pages)`,
      `Changes:  +${addedLines} added, -${removedLines} removed`,
      "----------------------------------------",
      ...plainLines,
    ].join("\n");

    return {
      files: [
        {
          name: "pdf-comparison-report.html",
          mimeType: "text/html;charset=utf-8",
          bytes: htmlBytes,
        },
      ],
      summary: `Compared ${docA.pageCount} vs ${docB.pageCount} pages: +${addedLines} added, -${removedLines} removed lines.`,
      extraTextOutput: plainPreview,
      extraJsonOutput: {
        originalPages: docA.pageCount,
        revisedPages: docB.pageCount,
        addedLines,
        removedLines,
      },
      stats: {
        originalBytes: fileA.size + fileB.size,
        processedBytes: htmlBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: docA.pageCount + docB.pageCount,
      },
    };
  },
};
