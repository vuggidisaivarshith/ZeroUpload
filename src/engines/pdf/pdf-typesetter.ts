import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFPage,
} from "@cantoo/pdf-lib";
import {
  PAPER_DIMENSIONS_PT,
  type PageOrientation,
  type PaperSizeKey,
} from "./pdf-shared";

export interface TypesetOptions {
  paperSize?: PaperSizeKey;
  orientation?: PageOrientation;
  marginPt?: number;
  baseFontSize?: number;
  addPageNumbers?: boolean;
}

export type LayoutBlock =
  | { kind: "heading"; level: 1 | 2 | 3; text: string }
  | { kind: "paragraph"; text: string; bold?: boolean; italic?: boolean; monospace?: boolean }
  | { kind: "list-item"; text: string; ordered?: boolean; index?: number }
  | { kind: "table"; rows: string[][]; title?: string }
  | { kind: "image"; bytes: Uint8Array; mimeType: "image/png" | "image/jpeg" }
  | { kind: "page-break" };

/**
 * Replaces characters outside Windows-1252 / WinAnsi so pdf-lib's StandardFonts
 * never throw encoding exceptions on smart typography or Unicode bullets.
 */
export function toWinAnsiSafeText(input: string): string {
  return input
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u2022/g, "*")
    .replace(/\u2192/g, "->")
    .replace(/\u2190/g, "<-")
    .replace(/\u20AC/g, "EUR")
    .replace(/\u2122/g, "(TM)")
    .replace(/\u2264/g, "<=")
    .replace(/\u2265/g, ">=")
    .replace(/\u2260/g, "!=")
    .replace(/\u2248/g, "~")
    .replace(/[\u2713\u2714]/g, "[x]")
    .replace(/\u2717/g, "[ ]")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, "?");
}

function wrapLine(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const safe = toWinAnsiSafeText(text).replace(/\r\n/g, "\n");
  const out: string[] = [];
  for (const rawLine of safe.split("\n")) {
    const words = rawLine.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      out.push("");
      continue;
    }
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        current = candidate;
      } else {
        if (current) out.push(current);
        // Break oversized single token if needed
        if (font.widthOfTextAtSize(word, size) > maxWidth) {
          let chunk = "";
          for (const ch of word) {
            if (font.widthOfTextAtSize(chunk + ch, size) <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) out.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) out.push(current);
  }
  return out;
}

export async function typesetBlocksToPdf(
  blocks: LayoutBlock[],
  options: TypesetOptions = {}
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const paper = options.paperSize && options.paperSize !== "Fit" ? options.paperSize : "A4";
  const [baseW, baseH] = PAPER_DIMENSIONS_PT[paper];
  const isLandscape = options.orientation === "landscape";
  const pageW = isLandscape ? baseH : baseW;
  const pageH = isLandscape ? baseW : baseH;
  const margin = Math.max(18, Number(options.marginPt ?? 42));
  const baseFontSize = Math.max(8, Math.min(18, Number(options.baseFontSize ?? 11)));
  const contentWidth = pageW - margin * 2;

  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  let page: PDFPage = pdfDoc.addPage([pageW, pageH]);
  let cursorY = pageH - margin;

  const ensureSpace = (neededHeight: number) => {
    if (cursorY - neededHeight < margin) {
      page = pdfDoc.addPage([pageW, pageH]);
      cursorY = pageH - margin;
    }
  };

  for (const block of blocks) {
    if (block.kind === "page-break") {
      page = pdfDoc.addPage([pageW, pageH]);
      cursorY = pageH - margin;
      continue;
    }

    if (block.kind === "heading") {
      const size =
        block.level === 1
          ? baseFontSize + 7
          : block.level === 2
            ? baseFontSize + 4
            : baseFontSize + 2;
      const lineH = size * 1.35;
      const lines = wrapLine(block.text, fontBold, size, contentWidth);
      cursorY -= 6;
      ensureSpace(lineH * Math.min(lines.length, 2));
      for (const l of lines) {
        ensureSpace(lineH);
        page.drawText(l, {
          x: margin,
          y: cursorY - size,
          size,
          font: fontBold,
          color: rgb(0.06, 0.09, 0.16),
        });
        cursorY -= lineH;
      }
      cursorY -= 4;
      continue;
    }

    if (block.kind === "paragraph" || block.kind === "list-item") {
      const font = block.kind === "paragraph"
        ? block.monospace
          ? fontMono
          : block.bold
            ? fontBold
            : block.italic
              ? fontItalic
              : fontRegular
        : fontRegular;
      const indent = block.kind === "list-item" ? 16 : 0;
      const prefix =
        block.kind === "list-item"
          ? block.ordered
            ? `${block.index ?? 1}. `
            : "* "
          : "";
      const text = `${prefix}${block.text}`;
      const lineH = baseFontSize * 1.45;
      const lines = wrapLine(text, font, baseFontSize, contentWidth - indent);
      for (const l of lines) {
        ensureSpace(lineH);
        page.drawText(l, {
          x: margin + indent,
          y: cursorY - baseFontSize,
          size: baseFontSize,
          font,
          color: rgb(0.12, 0.16, 0.23),
        });
        cursorY -= lineH;
      }
      cursorY -= block.kind === "list-item" ? 2 : 6;
      continue;
    }

    if (block.kind === "image") {
      try {
        const embedded =
          block.mimeType === "image/png"
            ? await pdfDoc.embedPng(block.bytes)
            : await pdfDoc.embedJpg(block.bytes);
        const maxH = pageH - margin * 2;
        const scale = Math.min(
          1,
          contentWidth / embedded.width,
          maxH / embedded.height
        );
        const drawW = embedded.width * scale;
        const drawH = embedded.height * scale;
        ensureSpace(drawH + 8);
        page.drawImage(embedded, {
          x: margin,
          y: cursorY - drawH,
          width: drawW,
          height: drawH,
        });
        cursorY -= drawH + 10;
      } catch {
        // Skip unsupported image payload
      }
      continue;
    }

    if (block.kind === "table" && block.rows.length > 0) {
      if (block.title) {
        ensureSpace(22);
        page.drawText(toWinAnsiSafeText(block.title), {
          x: margin,
          y: cursorY - 12,
          size: 12,
          font: fontBold,
          color: rgb(0.06, 0.09, 0.16),
        });
        cursorY -= 20;
      }

      const colCount = Math.max(1, ...block.rows.map((r) => r.length));
      const cellFontSize = Math.max(7.5, Math.min(9.5, baseFontSize - 1.5));
      const colW = contentWidth / colCount;
      const lineH = cellFontSize * 1.3;
      const cellPad = 4;
      const headerRow = block.rows[0];

      const drawTableRow = (row: string[], isHeader: boolean) => {
        const wrappedCells = Array.from({ length: colCount }, (_, c) =>
          wrapLine(
            row[c] ?? "",
            isHeader ? fontBold : fontRegular,
            cellFontSize,
            Math.max(12, colW - cellPad * 2)
          )
        );
        const maxLines = Math.max(1, ...wrappedCells.map((w) => w.length));
        const rowH = maxLines * lineH + cellPad * 2;

        if (cursorY - rowH < margin) {
          page = pdfDoc.addPage([pageW, pageH]);
          cursorY = pageH - margin;
          if (!isHeader && headerRow) {
            drawTableRow(headerRow, true);
          }
        }

        const topY = cursorY;
        if (isHeader) {
          page.drawRectangle({
            x: margin,
            y: topY - rowH,
            width: contentWidth,
            height: rowH,
            color: rgb(0.95, 0.96, 0.98),
          });
        }

        for (let c = 0; c < colCount; c++) {
          const cellX = margin + c * colW;
          page.drawRectangle({
            x: cellX,
            y: topY - rowH,
            width: colW,
            height: rowH,
            borderColor: rgb(0.82, 0.85, 0.9),
            borderWidth: 0.5,
          });
          const lines = wrappedCells[c];
          for (let li = 0; li < lines.length; li++) {
            page.drawText(lines[li], {
              x: cellX + cellPad,
              y: topY - cellPad - cellFontSize - li * lineH,
              size: cellFontSize,
              font: isHeader ? fontBold : fontRegular,
              color: rgb(0.1, 0.14, 0.2),
            });
          }
        }
        cursorY -= rowH;
      };

      for (let r = 0; r < block.rows.length; r++) {
        drawTableRow(block.rows[r], r === 0);
      }
      cursorY -= 10;
    }
  }

  const totalPages = pdfDoc.getPageCount();
  if (options.addPageNumbers) {
    for (let i = 0; i < totalPages; i++) {
      const p = pdfDoc.getPage(i);
      const label = `${i + 1} / ${totalPages}`;
      const w = fontRegular.widthOfTextAtSize(label, 9);
      p.drawText(label, {
        x: (pageW - w) / 2,
        y: 14,
        size: 9,
        font: fontRegular,
        color: rgb(0.4, 0.45, 0.5),
      });
    }
  }

  const bytes = await pdfDoc.save({ useObjectStreams: true });
  return { bytes, pageCount: totalPages };
}
