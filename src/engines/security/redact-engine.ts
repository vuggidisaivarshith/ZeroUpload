import { PDFDocument } from "@cantoo/pdf-lib";
import type { DocumentEngine } from "@/types/engine";
import { withExtension } from "@/lib/file-validation";
import { cleanupPdfJsDocument, openPdfJsDocument } from "@/lib/pdfjs-client";
import {
  loadPdfDocument,
  readFileAsUint8Array,
  validateSingleOrMultiPdf,
} from "../pdf/pdf-shared";

export interface RedactionBox {
  id: string;
  pageNumber: number; // 1-based
  // Normalized 0..1 coordinates from top-left
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RedactPdfOptions {
  boxes?: RedactionBox[];
  dpi?: number;
}

/**
 * Permanently destroys underlying text, images, and vector paths inside
 * redacted regions by rasterizing affected pages at high DPI with opaque
 * redaction fills baked into the pixel buffer and replacing those page streams.
 */
export const redactPdfEngine: DocumentEngine<RedactPdfOptions> = {
  id: "redact-pdf",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    if (typeof document === "undefined") {
      throw new Error(
        "Permanent pixel-destructive PDF redaction requires a browser Canvas context."
      );
    }

    const started = performance.now();
    const file = files[0];
    const boxes = options.boxes ?? [];
    if (boxes.length === 0) {
      throw new Error(
        "Draw at least one redaction box over sensitive content before applying redaction."
      );
    }

    const bytes = await readFileAsUint8Array(file);
    const srcDoc = await loadPdfDocument(bytes, file.name);
    const totalPages = srcDoc.getPageCount();
    const dpi = Math.min(250, Math.max(150, Number(options.dpi ?? 200)));
    const scale = dpi / 72;

    const boxesByPage = new Map<number, RedactionBox[]>();
    for (const b of boxes) {
      const list = boxesByPage.get(b.pageNumber) || [];
      list.push(b);
      boxesByPage.set(b.pageNumber, list);
    }

    const pdfjsDoc = await openPdfJsDocument(bytes);
    const outDoc = await PDFDocument.create();

    try {
      for (let p = 1; p <= totalPages; p++) {
        if (ctx.signal.aborted) throw new DOMException("Cancelled", "AbortError");
        ctx.onProgress({
          stage: "PROCESSING",
          percent: 25 + Math.round((p / totalPages) * 65),
          message: `Redacting page ${p} of ${totalPages}...`,
        });

        const pageBoxes = boxesByPage.get(p);
        if (!pageBoxes || pageBoxes.length === 0) {
          // Untouched page: preserve original vector fidelity cleanly
          const [copied] = await outDoc.copyPages(srcDoc, [p - 1]);
          outDoc.addPage(copied);
          continue;
        }

        // Affected page: render full page to Canvas, overwrite redacted regions
        // in the pixel buffer, and replace the page completely so zero underlying
        // text or vector streams remain recoverable.
        const pdfjsPage = await pdfjsDoc.getPage(p);
        const baseViewport = pdfjsPage.getViewport({ scale: 1 });
        const renderViewport = pdfjsPage.getViewport({ scale });

        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(renderViewport.width));
        canvas.height = Math.max(1, Math.round(renderViewport.height));
        const canvasCtx = canvas.getContext("2d");
        if (!canvasCtx) throw new Error("Canvas 2D context unavailable.");

        canvasCtx.fillStyle = "#ffffff";
        canvasCtx.fillRect(0, 0, canvas.width, canvas.height);

        await pdfjsPage.render({
          canvasContext: canvasCtx,
          canvas,
          viewport: renderViewport,
        }).promise;

        canvasCtx.fillStyle = "#000000";
        for (const box of pageBoxes) {
          const rx = Math.floor(box.x * canvas.width);
          const ry = Math.floor(box.y * canvas.height);
          const rw = Math.ceil(box.width * canvas.width);
          const rh = Math.ceil(box.height * canvas.height);
          canvasCtx.fillRect(rx, ry, rw, rh);
        }

        const pngBlob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(
            (b) =>
              b ? resolve(b) : reject(new Error("Redaction PNG encode failed.")),
            "image/png"
          )
        );
        const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
        const embedded = await outDoc.embedPng(pngBytes);

        const newPage = outDoc.addPage([baseViewport.width, baseViewport.height]);
        newPage.drawImage(embedded, {
          x: 0,
          y: 0,
          width: baseViewport.width,
          height: baseViewport.height,
        });

        pdfjsPage.cleanup();
      }
    } finally {
      await cleanupPdfJsDocument(pdfjsDoc);
    }

    const outBytes = await outDoc.save({ useObjectStreams: true });
    return {
      files: [
        {
          name: withExtension(file.name, "-redacted.pdf"),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: totalPages,
        },
      ],
      summary: `Permanently redacted ${boxes.length} region(s) across ${boxesByPage.size} affected page(s). Underlying text/objects on redacted pages were destroyed.`,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: totalPages,
      },
    };
  },
};
