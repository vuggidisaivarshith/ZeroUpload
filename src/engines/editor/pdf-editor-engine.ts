import { StandardFonts, rgb } from "@cantoo/pdf-lib";
import type { DocumentEngine } from "@/types/engine";
import { withExtension } from "@/lib/file-validation";
import {
  loadPdfDocument,
  readFileAsUint8Array,
  validateSingleOrMultiPdf,
} from "../pdf/pdf-shared";
import { toWinAnsiSafeText } from "../pdf/pdf-typesetter";

export type EditorToolType =
  | "text"
  | "image"
  | "signature"
  | "highlight"
  | "underline"
  | "strikethrough"
  | "draw"
  | "rect"
  | "ellipse"
  | "arrow"
  | "comment";

export interface EditorAnnotation {
  id: string;
  pageNumber: number; // 1-based
  type: EditorToolType;
  // Normalized 0..1 coordinates from top-left of page
  x: number;
  y: number;
  width?: number;
  height?: number;
  x2?: number;
  y2?: number;
  points?: Array<{ x: number; y: number }>;
  text?: string;
  fontSize?: number;
  colorHex?: string;
  opacity?: number;
  strokeWidth?: number;
  imageBytes?: Uint8Array;
  imageMimeType?: string;
}

function hexToRgbColor(hex: string | undefined) {
  const clean = (hex || "#dc2626").replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return rgb(0.86, 0.15, 0.15);
  return rgb(
    Number.parseInt(clean.slice(0, 2), 16) / 255,
    Number.parseInt(clean.slice(2, 4), 16) / 255,
    Number.parseInt(clean.slice(4, 6), 16) / 255
  );
}

export interface PdfEditorOptions {
  annotations?: EditorAnnotation[];
}

export const pdfEditorEngine: DocumentEngine<PdfEditorOptions> = {
  id: "edit-pdf",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const annotations = options.annotations ?? [];
    if (annotations.length === 0) {
      throw new Error(
        "Add at least one text, annotation, shape, image, or signature before saving."
      );
    }

    const bytes = await readFileAsUint8Array(file);
    const doc = await loadPdfDocument(bytes, file.name);
    const total = doc.getPageCount();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);

    for (let idx = 0; idx < annotations.length; idx++) {
      if (ctx.signal.aborted) throw new DOMException("Cancelled", "AbortError");
      const ann = annotations[idx];
      ctx.onProgress({
        stage: "PROCESSING",
        percent: 30 + Math.round(((idx + 1) / annotations.length) * 60),
        message: `Applying edit ${idx + 1} of ${annotations.length}...`,
      });

      const pageIdx = ann.pageNumber - 1;
      if (pageIdx < 0 || pageIdx >= total) continue;
      const page = doc.getPage(pageIdx);
      const { width: pageW, height: pageH } = page.getSize();
      const color = hexToRgbColor(ann.colorHex);

      if (ann.type === "text" && ann.text) {
        const size = Math.max(8, Math.min(72, ann.fontSize ?? 14));
        const px = ann.x * pageW;
        const py = pageH - ann.y * pageH - size;
        page.drawText(toWinAnsiSafeText(ann.text), {
          x: px,
          y: Math.max(8, py),
          size,
          font,
          color,
        });
      } else if (
        (ann.type === "image" || ann.type === "signature") &&
        ann.imageBytes &&
        ann.imageBytes.byteLength > 0
      ) {
        const embedded = ann.imageMimeType?.includes("png")
          ? await doc.embedPng(ann.imageBytes)
          : await doc.embedJpg(ann.imageBytes);
        const w = Math.max(20, (ann.width ?? 0.25) * pageW);
        const h = Math.max(16, (ann.height ?? 0.1) * pageH);
        const px = ann.x * pageW;
        const py = pageH - ann.y * pageH - h;
        page.drawImage(embedded, {
          x: px,
          y: Math.max(0, py),
          width: w,
          height: h,
        });
      } else if (ann.type === "highlight") {
        const w = Math.max(10, (ann.width ?? 0.2) * pageW);
        const h = Math.max(8, (ann.height ?? 0.03) * pageH);
        const px = ann.x * pageW;
        const py = pageH - ann.y * pageH - h;
        page.drawRectangle({
          x: px,
          y: Math.max(0, py),
          width: w,
          height: h,
          color: hexToRgbColor(ann.colorHex || "#facc15"),
          opacity: ann.opacity ?? 0.35,
        });
      } else if (ann.type === "underline" || ann.type === "strikethrough") {
        const startX = ann.x * pageW;
        const endX = (ann.x2 ?? ann.x + (ann.width ?? 0.2)) * pageW;
        const py = pageH - ann.y * pageH;
        page.drawLine({
          start: { x: startX, y: py },
          end: { x: endX, y: py },
          thickness: ann.strokeWidth ?? 1.8,
          color,
        });
      } else if (ann.type === "rect") {
        const w = Math.max(8, (ann.width ?? 0.15) * pageW);
        const h = Math.max(8, (ann.height ?? 0.1) * pageH);
        const px = ann.x * pageW;
        const py = pageH - ann.y * pageH - h;
        page.drawRectangle({
          x: px,
          y: Math.max(0, py),
          width: w,
          height: h,
          borderColor: color,
          borderWidth: ann.strokeWidth ?? 2,
        });
      } else if (ann.type === "ellipse") {
        const w = Math.max(8, (ann.width ?? 0.15) * pageW);
        const h = Math.max(8, (ann.height ?? 0.1) * pageH);
        const cx = ann.x * pageW + w / 2;
        const cy = pageH - ann.y * pageH - h / 2;
        page.drawEllipse({
          x: cx,
          y: cy,
          xScale: w / 2,
          yScale: h / 2,
          borderColor: color,
          borderWidth: ann.strokeWidth ?? 2,
        });
      } else if (ann.type === "arrow") {
        const x1 = ann.x * pageW;
        const y1 = pageH - ann.y * pageH;
        const x2 = (ann.x2 ?? ann.x + 0.15) * pageW;
        const y2 = pageH - (ann.y2 ?? ann.y) * pageH;
        const thickness = ann.strokeWidth ?? 2;
        page.drawLine({
          start: { x: x1, y: y1 },
          end: { x: x2, y: y2 },
          thickness,
          color,
        });
        // Arrowhead wings
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const headLen = 10;
        const a1 = angle + Math.PI * 0.82;
        const a2 = angle - Math.PI * 0.82;
        page.drawLine({
          start: { x: x2, y: y2 },
          end: {
            x: x2 + headLen * Math.cos(a1),
            y: y2 + headLen * Math.sin(a1),
          },
          thickness,
          color,
        });
        page.drawLine({
          start: { x: x2, y: y2 },
          end: {
            x: x2 + headLen * Math.cos(a2),
            y: y2 + headLen * Math.sin(a2),
          },
          thickness,
          color,
        });
      } else if (ann.type === "draw" && ann.points && ann.points.length >= 2) {
        const thickness = ann.strokeWidth ?? 2;
        for (let p = 1; p < ann.points.length; p++) {
          const prev = ann.points[p - 1];
          const curr = ann.points[p];
          page.drawLine({
            start: { x: prev.x * pageW, y: pageH - prev.y * pageH },
            end: { x: curr.x * pageW, y: pageH - curr.y * pageH },
            thickness,
            color,
          });
        }
      } else if (ann.type === "comment" && ann.text) {
        const px = ann.x * pageW;
        const py = pageH - ann.y * pageH;
        const safeText = toWinAnsiSafeText(ann.text).slice(0, 120);
        const boxW = Math.min(220, Math.max(100, safeText.length * 5.6 + 16));
        const boxH = 26;
        page.drawRectangle({
          x: px,
          y: Math.max(8, py - boxH),
          width: boxW,
          height: boxH,
          color: rgb(1, 0.96, 0.72),
          borderColor: rgb(0.85, 0.65, 0.13),
          borderWidth: 1,
        });
        page.drawText(`Note: ${safeText}`, {
          x: px + 6,
          y: Math.max(14, py - boxH + 8),
          size: 9,
          font: boldFont,
          color: rgb(0.3, 0.2, 0.05),
        });
      }
    }

    const outBytes = await doc.save({ useObjectStreams: true });
    return {
      files: [
        {
          name: withExtension(file.name, "-edited.pdf"),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: total,
        },
      ],
      summary: `Applied ${annotations.length} annotation/edit object(s) across ${total} page(s).`,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: total,
      },
    };
  },
};
