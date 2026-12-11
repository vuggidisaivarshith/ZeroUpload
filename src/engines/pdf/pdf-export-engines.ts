import { PDFDocument, PDFName } from "@cantoo/pdf-lib";
import type { DocumentEngine } from "@/types/engine";
import { withExtension } from "@/lib/file-validation";
import { analyzePdfLayout } from "./pdf-layout-analyzer";
import {
  loadPdfDocument,
  readFileAsUint8Array,
  validateSingleOrMultiPdf,
} from "./pdf-shared";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeCsvCell(val: string): string {
  const s = val.replace(/\r?\n/g, " ");
  if (/[",]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function escapeRtf(text: string): string {
  let out = "";
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (ch === "\\" || ch === "{" || ch === "}") {
      out += `\\${ch}`;
    } else if (code > 127) {
      out += `\\u${code}?`;
    } else {
      out += ch;
    }
  }
  return out;
}

export const pdfToWordEngine: DocumentEngine<Record<string, unknown>> = {
  id: "pdf-to-word",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    await loadPdfDocument(bytes, file.name);

    const conversionMode =
      typeof options?.conversionMode === "string"
        ? options.conversionMode
        : "editable";

    if (conversionMode === "visual" && typeof document !== "undefined") {
      const pdfjs = await import("pdfjs-dist");
      const { Document, ImageRun, Packer, PageBreak, Paragraph } =
        await import("docx");
      const doc = await pdfjs.getDocument({ data: bytes.slice() }).promise;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const children: any[] = [];

      for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
        ctx.onProgress({
          stage: "PROCESSING",
          percent: 20 + Math.round((pageNum / doc.numPages) * 65),
          message: `Rendering visual page ${pageNum} of ${doc.numPages}...`,
        });
        const page = await doc.getPage(pageNum);
        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        const context = canvas.getContext("2d");
        if (context) {
          await page.render({ canvasContext: context, viewport, canvas }).promise;
          const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob((b) => resolve(b), "image/png")
          );
          if (blob) {
            const imgBytes = new Uint8Array(await blob.arrayBuffer());
            const maxW = 600;
            const scale = maxW / canvas.width;
            if (pageNum > 1) {
              children.push(new Paragraph({ children: [new PageBreak()] }));
            }
            children.push(
              new Paragraph({
                children: [
                  new ImageRun({
                    data: imgBytes,
                    transformation: {
                      width: maxW,
                      height: Math.max(40, Math.round(canvas.height * scale)),
                    },
                    type: "png",
                  }),
                ],
              })
            );
          }
        }
      }

      const outDoc = new Document({ sections: [{ children }] });
      const outBuffer = await Packer.toBlob(outDoc);
      const outBytes = new Uint8Array(await outBuffer.arrayBuffer());
      return {
        files: [
          {
            name: withExtension(file.name, "docx"),
            mimeType:
              "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            bytes: outBytes,
            pageCount: doc.numPages,
          },
        ],
        summary: `Converted ${doc.numPages} page(s) to visual Word document.`,
        warnings: [
          "Visual Design mode preserved exact page appearance as high-resolution embedded pages (text inside these pages is not directly editable).",
        ],
        durationMs: Math.round(performance.now() - started),
      };
    }

    const analysis = await analyzePdfLayout(bytes, {
      extractImages: true,
      onPage: (p, t) =>
        ctx.onProgress({
          stage: "PROCESSING",
          percent: 25 + Math.round((p / t) * 55),
          message: `Analyzing layout on page ${p} of ${t}...`,
        }),
      signal: ctx.signal,
    });

    const warnings: string[] = [];
    if (analysis.isLikelyScanned) {
      warnings.push(
        "This PDF appears to be scanned (almost no selectable text found). Use OCR PDF first for editable text extraction."
      );
    }

    const {
      Document,
      HeadingLevel,
      ImageRun,
      Packer,
      PageBreak,
      Paragraph,
      Table,
      TableCell,
      TableRow,
      TextRun,
      WidthType,
    } = await import("docx");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const children: any[] = [];

    for (let i = 0; i < analysis.pages.length; i++) {
      const page = analysis.pages[i];
      if (i > 0) {
        children.push(new Paragraph({ children: [new PageBreak()] }));
      }

      for (const block of page.blocks) {
        if (block.kind === "heading") {
          const heading =
            block.headingLevel === 1
              ? HeadingLevel.HEADING_1
              : block.headingLevel === 2
                ? HeadingLevel.HEADING_2
                : HeadingLevel.HEADING_3;
          children.push(
            new Paragraph({
              heading,
              children: [new TextRun({ text: block.text, bold: true })],
              spacing: { after: 140 },
            })
          );
        } else if (block.kind === "list-item") {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              children: [
                new TextRun(
                  block.text.replace(/^([•●▪\-*]|\d+[.)])\s+/, "")
                ),
              ],
              spacing: { after: 80 },
            })
          );
        } else if (block.kind === "table" && block.rows && block.rows.length > 0) {
          const tableRows = block.rows.map(
            (row, rowIdx) =>
              new TableRow({
                children: row.map(
                  (cellText) =>
                    new TableCell({
                      children: [
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: cellText,
                              bold: rowIdx === 0,
                            }),
                          ],
                        }),
                      ],
                    })
                ),
              })
          );
          children.push(
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: tableRows,
            })
          );
          children.push(new Paragraph({ text: "", spacing: { after: 120 } }));
        } else {
          const runs = block.lines.flatMap((line, lineIdx) => {
            const items = line.runs.map(
              (r) =>
                new TextRun({
                  text: r.text,
                  bold: r.isBold,
                  italics: r.isItalic,
                  size: Math.round(Math.min(48, Math.max(16, r.fontSize * 2))),
                })
            );
            if (lineIdx < block.lines.length - 1) {
              items.push(new TextRun({ text: " " }));
            }
            return items;
          });
          children.push(
            new Paragraph({
              children: runs.length > 0 ? runs : [new TextRun(block.text)],
              spacing: { after: 120 },
            })
          );
        }
      }

      for (const img of page.images) {
        const scale = Math.min(1, 520 / Math.max(1, img.width));
        children.push(
          new Paragraph({
            children: [
              new ImageRun({
                type: "png",
                data: img.pngBytes,
                transformation: {
                  width: Math.max(16, Math.round(img.width * scale)),
                  height: Math.max(16, Math.round(img.height * scale)),
                },
              }),
            ],
            spacing: { after: 120 },
          })
        );
      }
    }

    if (children.length === 0) {
      children.push(
        new Paragraph({
          children: [
            new TextRun(
              "No selectable text or raster images were detected in this PDF."
            ),
          ],
        })
      );
    }

    const doc = new Document({
      sections: [{ children }],
    });

    const outBuffer = new Uint8Array(await Packer.toArrayBuffer(doc));
    return {
      files: [
        {
          name: withExtension(file.name, ".docx"),
          mimeType:
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          bytes: outBuffer,
          pageCount: analysis.pageCount,
        },
      ],
      summary: `Reconstructed ${analysis.pageCount} page(s) into an editable Word (.docx) document.`,
      warnings: warnings.length > 0 ? warnings : undefined,
      stats: {
        originalBytes: file.size,
        processedBytes: outBuffer.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: analysis.pageCount,
      },
    };
  },
};

export const pdfToExcelEngine: DocumentEngine<{ combineSheets?: boolean }> = {
  id: "pdf-to-excel",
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
          percent: 25 + Math.round((p / t) * 55),
          message: `Detecting table grids on page ${p} of ${t}...`,
        }),
      signal: ctx.signal,
    });

    const ExcelJS = await import("exceljs");
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "LocalDoc Studio";
    const combine = options.combineSheets ?? false;

    const warnings: string[] = [];
    if (analysis.isLikelyScanned) {
      warnings.push(
        "No selectable text layer detected; scanned PDFs require OCR before tabular extraction."
      );
    }

    let totalRowsWritten = 0;
    const parseCell = (raw: string): string | number => {
      const cleaned = raw.replace(/,/g, "").trim();
      if (/^-?\d+(\.\d+)?$/.test(cleaned)) {
        const num = Number(cleaned);
        if (Number.isFinite(num)) return num;
      }
      return raw;
    };

    if (combine) {
      const sheet = workbook.addWorksheet("Extracted Tables");
      for (const page of analysis.pages) {
        const rows =
          page.tableRows.length > 0
            ? page.tableRows
            : page.lines.map((l) => [l.text]);
        for (const row of rows) {
          sheet.addRow(row.map(parseCell));
          totalRowsWritten++;
        }
      }
    } else {
      for (const page of analysis.pages) {
        const sheet = workbook.addWorksheet(`Page ${page.pageNumber}`);
        const rows =
          page.tableRows.length > 0
            ? page.tableRows
            : page.lines.map((l) => [l.text]);
        rows.forEach((row, idx) => {
          const excelRow = sheet.addRow(row.map(parseCell));
          if (idx === 0 && page.tableRows.length > 0) {
            excelRow.font = { bold: true };
          }
          totalRowsWritten++;
        });
        sheet.columns.forEach((col) => {
          col.width = 20;
        });
      }
    }

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    const outBytes = new Uint8Array(arrayBuffer);

    return {
      files: [
        {
          name: withExtension(file.name, ".xlsx"),
          mimeType:
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          bytes: outBytes,
          pageCount: analysis.pageCount,
        },
      ],
      summary: `Extracted ${totalRowsWritten} row(s) across ${analysis.pageCount} page(s) into Excel (.xlsx).`,
      warnings: warnings.length > 0 ? warnings : undefined,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: analysis.pageCount,
      },
    };
  },
};

export const pdfToPptxEngine: DocumentEngine<Record<string, unknown>> = {
  id: "pdf-to-pptx",
  validateInput: validateSingleOrMultiPdf,
  async process(files, _options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    await loadPdfDocument(bytes, file.name);

    const analysis = await analyzePdfLayout(bytes, {
      extractImages: true,
      onPage: (p, t) =>
        ctx.onProgress({
          stage: "PROCESSING",
          percent: 25 + Math.round((p / t) * 55),
          message: `Reconstructing slide ${p} of ${t}...`,
        }),
      signal: ctx.signal,
    });

    const { default: PptxGenJS } = await import("pptxgenjs");
    const pptx = new PptxGenJS();

    const firstPage = analysis.pages[0];
    const slideWInches = firstPage ? firstPage.widthPt / 72 : 10;
    const slideHInches = firstPage ? firstPage.heightPt / 72 : 5.625;
    pptx.defineLayout({
      name: "PDF_MATCH",
      width: slideWInches,
      height: slideHInches,
    });
    pptx.layout = "PDF_MATCH";

    const warnings: string[] = [];
    if (analysis.isLikelyScanned) {
      warnings.push(
        "Scanned PDF detected; editable text objects require selectable text or prior OCR."
      );
    }

    for (const page of analysis.pages) {
      const slide = pptx.addSlide();
      const pageWIn = page.widthPt / 72;
      const pageHIn = page.heightPt / 72;

      for (const block of page.blocks) {
        if (block.kind === "table" && block.rows && block.rows.length > 0) {
          const tableData = block.rows.map((row) =>
            row.map((cell) => ({ text: cell }))
          );
          slide.addTable(tableData, {
            x: Math.max(0.25, block.x / 72),
            y: Math.max(0.25, block.y / 72),
            w: Math.max(2, pageWIn - 0.6),
            fontSize: 10,
            border: { pt: 0.5, color: "CBD5E1" },
          });
        } else {
          const xIn = Math.min(pageWIn - 1, Math.max(0.2, block.x / 72));
          const yIn = Math.min(pageHIn - 0.5, Math.max(0.15, (block.y - block.height) / 72));
          const wIn = Math.max(1.5, pageWIn - xIn - 0.3);
          const fontSize = Math.round(
            Math.min(36, Math.max(9, block.lines[0]?.fontSize ?? 12))
          );
          slide.addText(block.text, {
            x: xIn,
            y: yIn,
            w: wIn,
            h: Math.max(0.35, block.height / 72 + 0.15),
            fontSize,
            bold: block.kind === "heading",
            color: "0F172A",
            valign: "top",
          });
        }
      }

      for (const img of page.images) {
        const b64 = uint8ToBase64(img.pngBytes);
        const wIn = Math.min(pageWIn * 0.45, img.width / 96);
        const hIn = (wIn * img.height) / Math.max(1, img.width);
        slide.addImage({
          data: `image/png;base64,${b64}`,
          x: 0.4,
          y: Math.max(0.4, pageHIn - hIn - 0.4),
          w: wIn,
          h: hIn,
        });
      }
    }

    const outArrBuf = (await pptx.write({
      outputType: "uint8array",
    })) as Uint8Array;

    return {
      files: [
        {
          name: withExtension(file.name, ".pptx"),
          mimeType:
            "application/vnd.openxmlformats-officedocument.presentationml.presentation",
          bytes: outArrBuf,
          pageCount: analysis.pageCount,
        },
      ],
      summary: `Converted ${analysis.pageCount} PDF page(s) into editable PowerPoint slides.`,
      warnings: warnings.length > 0 ? warnings : undefined,
      stats: {
        originalBytes: file.size,
        processedBytes: outArrBuf.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: analysis.pageCount,
      },
    };
  },
};

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export const pdfToTxtEngine: DocumentEngine<Record<string, unknown>> = {
  id: "pdf-to-txt",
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
          name: withExtension(file.name, ".txt"),
          mimeType: "text/plain;charset=utf-8",
          bytes: outBytes,
          pageCount: analysis.pageCount,
        },
      ],
      summary: `Extracted ${analysis.totalCharacters} characters across ${analysis.pageCount} page(s).`,
      warnings: analysis.isLikelyScanned
        ? ["No embedded text found — run OCR PDF to recognize scanned text."]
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

export const pdfToMarkdownEngine: DocumentEngine<Record<string, unknown>> = {
  id: "pdf-to-markdown",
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
          message: `Building Markdown from page ${p} of ${t}...`,
        }),
      signal: ctx.signal,
    });

    const chunks: string[] = [];
    for (const page of analysis.pages) {
      if (analysis.pageCount > 1) {
        chunks.push(`<!-- Page ${page.pageNumber} -->`);
      }
      for (const block of page.blocks) {
        if (block.kind === "heading") {
          const hashes = "#".repeat(block.headingLevel ?? 2);
          chunks.push(`${hashes} ${block.text}`);
        } else if (block.kind === "list-item") {
          chunks.push(
            `- ${block.text.replace(/^([•●▪\-*]|\d+[.)])\s+/, "")}`
          );
        } else if (block.kind === "table" && block.rows && block.rows.length > 0) {
          const header = block.rows[0];
          const sep = header.map(() => "---");
          chunks.push(`| ${header.join(" | ")} |`);
          chunks.push(`| ${sep.join(" | ")} |`);
          for (let r = 1; r < block.rows.length; r++) {
            chunks.push(`| ${block.rows[r].join(" | ")} |`);
          }
        } else {
          chunks.push(block.text);
        }
      }
    }

    const md = chunks.join("\n\n");
    const outBytes = new TextEncoder().encode(md);

    return {
      files: [
        {
          name: withExtension(file.name, ".md"),
          mimeType: "text/markdown;charset=utf-8",
          bytes: outBytes,
          pageCount: analysis.pageCount,
        },
      ],
      summary: `Converted ${analysis.pageCount} page(s) to Markdown.`,
      extraTextOutput: md,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: analysis.pageCount,
      },
    };
  },
};

export const pdfToHtmlEngine: DocumentEngine<Record<string, unknown>> = {
  id: "pdf-to-html",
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
          message: `Generating HTML from page ${p} of ${t}...`,
        }),
      signal: ctx.signal,
    });

    const bodyParts: string[] = [];
    for (const page of analysis.pages) {
      bodyParts.push(`<section data-page="${page.pageNumber}">`);
      for (const block of page.blocks) {
        if (block.kind === "heading") {
          const tag = `h${block.headingLevel ?? 2}`;
          bodyParts.push(`<${tag}>${escapeHtml(block.text)}</${tag}>`);
        } else if (block.kind === "list-item") {
          bodyParts.push(
            `<ul><li>${escapeHtml(
              block.text.replace(/^([•●▪\-*]|\d+[.)])\s+/, "")
            )}</li></ul>`
          );
        } else if (block.kind === "table" && block.rows) {
          bodyParts.push("<table>");
          block.rows.forEach((row, rIdx) => {
            const cellTag = rIdx === 0 ? "th" : "td";
            bodyParts.push(
              `<tr>${row
                .map((c) => `<${cellTag}>${escapeHtml(c)}</${cellTag}>`)
                .join("")}</tr>`
            );
          });
          bodyParts.push("</table>");
        } else {
          bodyParts.push(`<p>${escapeHtml(block.text)}</p>`);
        }
      }
      bodyParts.push("</section>");
    }

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(file.name)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 820px; margin: 2rem auto; padding: 0 1rem; line-height: 1.6; color: #0f172a; }
    section { padding-bottom: 1.5rem; margin-bottom: 1.5rem; border-bottom: 1px solid #e2e8f0; }
    table { width: 100%; border-collapse: collapse; margin: 1rem 0; }
    th, td { border: 1px solid #cbd5e1; padding: 0.45rem 0.6rem; text-align: left; }
    th { background: #f8fafc; }
  </style>
</head>
<body>
${bodyParts.join("\n")}
</body>
</html>`;

    const outBytes = new TextEncoder().encode(html);
    return {
      files: [
        {
          name: withExtension(file.name, ".html"),
          mimeType: "text/html;charset=utf-8",
          bytes: outBytes,
          pageCount: analysis.pageCount,
        },
      ],
      summary: `Converted ${analysis.pageCount} page(s) to standalone HTML5.`,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: analysis.pageCount,
      },
    };
  },
};

export const pdfToRtfEngine: DocumentEngine<Record<string, unknown>> = {
  id: "pdf-to-rtf",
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
          message: `Building RTF from page ${p} of ${t}...`,
        }),
      signal: ctx.signal,
    });

    const parts: string[] = [
      "{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Helvetica;}}\\fs22",
    ];
    for (const page of analysis.pages) {
      for (const block of page.blocks) {
        if (block.kind === "heading") {
          parts.push(`\\pard\\b\\fs28 ${escapeRtf(block.text)}\\b0\\fs22\\par`);
        } else {
          parts.push(`\\pard ${escapeRtf(block.text)}\\par`);
        }
      }
      parts.push("\\page");
    }
    parts.push("}");

    const rtfText = parts.join("\n");
    const outBytes = new TextEncoder().encode(rtfText);

    return {
      files: [
        {
          name: withExtension(file.name, ".rtf"),
          mimeType: "application/rtf",
          bytes: outBytes,
          pageCount: analysis.pageCount,
        },
      ],
      summary: `Converted ${analysis.pageCount} page(s) to Rich Text Format (.rtf).`,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: analysis.pageCount,
      },
    };
  },
};

export const pdfToCsvEngine: DocumentEngine<Record<string, unknown>> = {
  id: "pdf-to-csv",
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
          message: `Extracting tabular rows on page ${p} of ${t}...`,
        }),
      signal: ctx.signal,
    });

    const allRows: string[][] = [];
    for (const page of analysis.pages) {
      if (page.tableRows.length > 0) {
        allRows.push(...page.tableRows);
      } else {
        for (const line of page.lines) {
          allRows.push([line.text]);
        }
      }
    }

    const csv = allRows
      .map((row) => row.map(escapeCsvCell).join(","))
      .join("\r\n");
    const outBytes = new TextEncoder().encode(csv);

    return {
      files: [
        {
          name: withExtension(file.name, ".csv"),
          mimeType: "text/csv;charset=utf-8",
          bytes: outBytes,
          pageCount: analysis.pageCount,
        },
      ],
      summary: `Exported ${allRows.length} CSV row(s) from ${analysis.pageCount} page(s).`,
      extraTextOutput: csv,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: analysis.pageCount,
      },
    };
  },
};

export const pdfToPdfAEngine: DocumentEngine<{ conformance?: "1b" | "2b" }> = {
  id: "pdf-to-pdfa",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    const src = await loadPdfDocument(bytes, file.name);
    const conformance = options.conformance ?? "2b";

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 55,
      message: `Preparing PDF/A-${conformance} archival structure...`,
    });

    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(src, src.getPageIndices());
    copied.forEach((p) => outDoc.addPage(p));

    const title = src.getTitle() || file.name;
    outDoc.setTitle(title);
    outDoc.setProducer("LocalDoc Studio PDF/A Preparer");
    outDoc.setCreator("LocalDoc Studio");

    // Remove interactive JS actions if present
    try {
      outDoc.catalog.delete(PDFName.of("OpenAction"));
    } catch {
      // ignore
    }

    const part = conformance === "1b" ? "1" : "2";
    const xmp = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/">
      <pdfaid:part>${part}</pdfaid:part>
      <pdfaid:conformance>B</pdfaid:conformance>
    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;

    const xmpStream = outDoc.context.stream(xmp, {
      Type: "Metadata",
      Subtype: "XML",
    });
    const xmpRef = outDoc.context.register(xmpStream);
    outDoc.catalog.set(PDFName.of("Metadata"), xmpRef);

    const outBytes = await outDoc.save({ useObjectStreams: false });

    return {
      files: [
        {
          name: withExtension(file.name, `-pdfa-${conformance}.pdf`),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: outDoc.getPageCount(),
        },
      ],
      summary: `Embedded PDF/A-${conformance} XMP identification metadata (${outDoc.getPageCount()} pages).`,
      warnings: [
        "Note: Embedded XMP PDF/A markers and flattened actions were applied locally. Full ICC color-profile re-embedding for external unembedded fonts requires desktop preflight tools.",
      ],
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: outDoc.getPageCount(),
      },
    };
  },
};
