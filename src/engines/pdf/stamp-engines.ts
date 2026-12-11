import { StandardFonts, degrees, rgb } from "@cantoo/pdf-lib";
import type { DocumentEngine } from "@/types/engine";
import { withExtension } from "@/lib/file-validation";
import { parsePageRangesToZeroBased } from "@/lib/page-ranges";
import {
  loadPdfDocument,
  readFileAsUint8Array,
  validateSingleOrMultiPdf,
} from "./pdf-shared";

export interface WatermarkOptions {
  text?: string;
  opacity?: number; // 0.05..1
  fontSize?: number;
  angle?: number;
  colorHex?: string;
  ranges?: string;
  imageBytes?: Uint8Array;
  imageMimeType?: string;
}

function hexToRgb(hex: string) {
  const clean = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return rgb(0.86, 0.15, 0.15);
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

export const addWatermarkEngine: DocumentEngine<WatermarkOptions> = {
  id: "add-watermark",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    const doc = await loadPdfDocument(bytes, file.name);
    const total = doc.getPageCount();
    const indices = parsePageRangesToZeroBased(
      String(options.ranges ?? "all"),
      total,
      { deduplicate: true }
    );

    const opacity = Math.min(1, Math.max(0.05, Number(options.opacity ?? 0.25)));
    const angle = Number(options.angle ?? 45);
    const fontSize = Math.min(140, Math.max(12, Number(options.fontSize ?? 48)));
    const text = String(options.text ?? "CONFIDENTIAL").trim() || "CONFIDENTIAL";

    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const color = hexToRgb(String(options.colorHex ?? "#dc2626"));

    let embeddedImg = null;
    if (options.imageBytes && options.imageBytes.byteLength > 0) {
      if (options.imageMimeType?.includes("png")) {
        embeddedImg = await doc.embedPng(options.imageBytes);
      } else {
        embeddedImg = await doc.embedJpg(options.imageBytes);
      }
    }

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 60,
      message: `Applying watermark to ${indices.length} page(s)...`,
    });

    for (const idx of indices) {
      const page = doc.getPage(idx);
      const { width, height } = page.getSize();

      if (embeddedImg) {
        const targetW = Math.min(width * 0.45, embeddedImg.width);
        const scale = targetW / embeddedImg.width;
        const targetH = embeddedImg.height * scale;
        page.drawImage(embeddedImg, {
          x: (width - targetW) / 2,
          y: (height - targetH) / 2,
          width: targetW,
          height: targetH,
          opacity,
        });
      } else {
        const textWidth = font.widthOfTextAtSize(text, fontSize);
        const rad = (angle * Math.PI) / 180;
        const cx = width / 2;
        const cy = height / 2;
        page.drawText(text, {
          x: cx - (textWidth / 2) * Math.cos(rad),
          y: cy - (textWidth / 2) * Math.sin(rad),
          size: fontSize,
          font,
          color,
          opacity,
          rotate: degrees(angle),
        });
      }
    }

    const outBytes = await doc.save({ useObjectStreams: true });
    return {
      files: [
        {
          name: withExtension(file.name, "-watermarked.pdf"),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: total,
        },
      ],
      summary: `Applied watermark across ${indices.length} page(s).`,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: total,
      },
    };
  },
};

export interface PageNumbersOptions {
  position?:
    | "bottom-center"
    | "bottom-right"
    | "bottom-left"
    | "top-center"
    | "top-right"
    | "top-left";
  format?: string; // e.g. "Page {n} of {total}"
  startNumber?: number;
  skipFirst?: boolean;
  fontSize?: number;
  margin?: number;
}

export const addPageNumbersEngine: DocumentEngine<PageNumbersOptions> = {
  id: "add-page-numbers",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    const doc = await loadPdfDocument(bytes, file.name);
    const total = doc.getPageCount();
    const font = await doc.embedFont(StandardFonts.Helvetica);

    const position = options.position ?? "bottom-center";
    const format = String(options.format ?? "Page {n} of {total}");
    const startNumber = Number(options.startNumber ?? 1);
    const skipFirst = Boolean(options.skipFirst ?? false);
    const fontSize = Math.min(28, Math.max(8, Number(options.fontSize ?? 11)));
    const margin = Math.min(72, Math.max(12, Number(options.margin ?? 24)));

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 60,
      message: `Numbering ${total} page(s)...`,
    });

    for (let i = 0; i < total; i++) {
      if (skipFirst && i === 0) continue;
      const page = doc.getPage(i);
      const { width, height } = page.getSize();
      const displayNum = startNumber + (skipFirst ? i - 1 : i);
      const displayTotal = startNumber + (skipFirst ? total - 2 : total - 1);
      const label = format
        .replace(/\{n\}/g, String(displayNum))
        .replace(/\{total\}/g, String(displayTotal));

      const textW = font.widthOfTextAtSize(label, fontSize);
      const isTop = position.startsWith("top-");
      const y = isTop ? height - margin - fontSize : margin;
      let x = (width - textW) / 2;
      if (position.endsWith("-left")) x = margin;
      if (position.endsWith("-right")) x = width - margin - textW;

      page.drawText(label, {
        x,
        y,
        size: fontSize,
        font,
        color: rgb(0.2, 0.23, 0.28),
      });
    }

    const outBytes = await doc.save({ useObjectStreams: true });
    return {
      files: [
        {
          name: withExtension(file.name, "-numbered.pdf"),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: total,
        },
      ],
      summary: `Added page numbers to ${skipFirst ? Math.max(0, total - 1) : total} page(s).`,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: total,
      },
    };
  },
};

export interface HeadersFootersOptions {
  headerLeft?: string;
  headerCenter?: string;
  headerRight?: string;
  footerLeft?: string;
  footerCenter?: string;
  footerRight?: string;
  fontSize?: number;
  margin?: number;
}

export const headersFootersEngine: DocumentEngine<HeadersFootersOptions> = {
  id: "headers-footers",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    const doc = await loadPdfDocument(bytes, file.name);
    const total = doc.getPageCount();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const fontSize = Math.min(20, Math.max(8, Number(options.fontSize ?? 10)));
    const margin = Math.min(72, Math.max(12, Number(options.margin ?? 28)));

    const renderToken = (tpl: string | undefined, pageNum: number) =>
      String(tpl || "")
        .replace(/\{\{page\}\}/gi, String(pageNum))
        .replace(/\{\{pages\}\}/gi, String(total));

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 60,
      message: `Applying headers & footers to ${total} page(s)...`,
    });

    for (let i = 0; i < total; i++) {
      const page = doc.getPage(i);
      const { width, height } = page.getSize();
      const pageNum = i + 1;
      const drawColor = rgb(0.25, 0.28, 0.34);

      const slots: Array<{ text: string; xAlign: "left" | "center" | "right"; y: number }> = [
        { text: renderToken(options.headerLeft, pageNum), xAlign: "left", y: height - margin },
        { text: renderToken(options.headerCenter, pageNum), xAlign: "center", y: height - margin },
        { text: renderToken(options.headerRight, pageNum), xAlign: "right", y: height - margin },
        { text: renderToken(options.footerLeft, pageNum), xAlign: "left", y: margin },
        { text: renderToken(options.footerCenter, pageNum), xAlign: "center", y: margin },
        { text: renderToken(options.footerRight, pageNum), xAlign: "right", y: margin },
      ];

      for (const slot of slots) {
        if (!slot.text.trim()) continue;
        const w = font.widthOfTextAtSize(slot.text, fontSize);
        const x =
          slot.xAlign === "left"
            ? margin
            : slot.xAlign === "right"
              ? width - margin - w
              : (width - w) / 2;
        page.drawText(slot.text, {
          x,
          y: slot.y,
          size: fontSize,
          font,
          color: drawColor,
        });
      }
    }

    const outBytes = await doc.save({ useObjectStreams: true });
    return {
      files: [
        {
          name: withExtension(file.name, "-headers-footers.pdf"),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: total,
        },
      ],
      summary: `Stamped headers and footers across ${total} page(s).`,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: total,
      },
    };
  },
};
