import { PDFDocument } from "@cantoo/pdf-lib";
import type { DocumentEngine } from "@/types/engine";
import { sanitizeFilename, withExtension } from "@/lib/file-validation";
import { cleanupPdfJsDocument, openPdfJsDocument } from "@/lib/pdfjs-client";
import { downloadAndCacheOcrLanguage } from "@/lib/offline-db";
import {
  loadPdfDocument,
  readFileAsUint8Array,
  validateSingleOrMultiPdf,
} from "../pdf/pdf-shared";

export interface OcrOptions {
  languages?: string[]; // e.g. ["eng", "hin"]
  outputFormat?: "searchable-pdf" | "txt" | "both";
  dpi?: number;
}

async function loadTesseractWorker(languages: string[]) {
  const { createWorker } = await import("tesseract.js");
  for (const code of languages) {
    await downloadAndCacheOcrLanguage(code);
  }

  const isOffline =
    typeof navigator !== "undefined" && navigator.onLine === false;

  const worker = await createWorker(languages.join("+"), 1, {
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr/core",
    langPath: isOffline ? "/ocr" : "https://tessdata.projectnaptha.com/4.0.0",
    workerBlobURL: false,
    cacheMethod: isOffline ? "readOnly" : "write",
    errorHandler: (err) => {
      throw new Error(typeof err === "string" ? err : "Tesseract OCR worker error.");
    },
  });
  return worker;
}

export const ocrPdfEngine: DocumentEngine<OcrOptions> = {
  id: "ocr-pdf",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    if (typeof document === "undefined") {
      throw new Error("OCR PDF rendering requires a browser Canvas context.");
    }

    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    await loadPdfDocument(bytes, file.name);

    const languages =
      options.languages && options.languages.length > 0
        ? options.languages
        : ["eng"];
    const outputFormat = options.outputFormat ?? "both";
    const dpi = Math.min(250, Math.max(120, Number(options.dpi ?? 180)));
    const scale = dpi / 72;

    ctx.onProgress({
      stage: "LOADING_ENGINE",
      percent: 20,
      message: `Preparing OCR engine & language pack(s): ${languages.join("+")}...`,
    });

    const worker = await loadTesseractWorker(languages);
    const pdfjsDoc = await openPdfJsDocument(bytes);
    const totalPages = pdfjsDoc.numPages;

    const mergedSearchable = await PDFDocument.create();
    const pageTexts: string[] = [];
    const confidences: number[] = [];

    try {
      for (let p = 1; p <= totalPages; p++) {
        if (ctx.signal.aborted) throw new DOMException("Cancelled", "AbortError");
        ctx.onProgress({
          stage: "PROCESSING",
          percent: 25 + Math.round(((p - 0.5) / totalPages) * 65),
          message: `Running OCR on page ${p} of ${totalPages}...`,
        });

        const page = await pdfjsDoc.getPage(p);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        const canvasCtx = canvas.getContext("2d");
        if (!canvasCtx) throw new Error("Canvas 2D context unavailable.");

        canvasCtx.fillStyle = "#ffffff";
        canvasCtx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: canvasCtx, canvas, viewport }).promise;

        const wantPdf =
          outputFormat === "searchable-pdf" || outputFormat === "both";
        const result = await worker.recognize(
          canvas,
          { pdfTitle: sanitizeFilename(file.name) },
          { text: true, pdf: wantPdf }
        );

        pageTexts.push(`--- Page ${p} ---\n${result.data.text.trim()}`);
        if (typeof result.data.confidence === "number") {
          confidences.push(result.data.confidence);
        }

        if (wantPdf && result.data.pdf && result.data.pdf.length > 0) {
          const singlePdfBytes = new Uint8Array(result.data.pdf);
          const singleDoc = await PDFDocument.load(singlePdfBytes);
          const copied = await mergedSearchable.copyPages(
            singleDoc,
            singleDoc.getPageIndices()
          );
          copied.forEach((cp) => mergedSearchable.addPage(cp));
        }

        page.cleanup();
      }
    } finally {
      await cleanupPdfJsDocument(pdfjsDoc);
      await worker.terminate();
    }

    const combinedText = pageTexts.join("\n\n");
    const avgConfidence =
      confidences.length > 0
        ? confidences.reduce((a, b) => a + b, 0) / confidences.length
        : 0;

    const outFiles = [];
    if (outputFormat === "searchable-pdf" || outputFormat === "both") {
      const pdfOutBytes = await mergedSearchable.save({ useObjectStreams: true });
      outFiles.push({
        name: withExtension(file.name, "-searchable.pdf"),
        mimeType: "application/pdf",
        bytes: pdfOutBytes,
        pageCount: totalPages,
      });
    }
    if (outputFormat === "txt" || outputFormat === "both") {
      const txtBytes = new TextEncoder().encode(combinedText);
      outFiles.push({
        name: withExtension(file.name, "-ocr.txt"),
        mimeType: "text/plain;charset=utf-8",
        bytes: txtBytes,
        pageCount: totalPages,
      });
    }

    return {
      files: outFiles,
      summary: `OCR completed across ${totalPages} page(s) in ${languages.join("+")} (avg confidence: ${avgConfidence.toFixed(1)}%).`,
      extraTextOutput: combinedText,
      stats: {
        originalBytes: file.size,
        processedBytes: outFiles.reduce((s, f) => s + f.bytes.byteLength, 0),
        durationMs: performance.now() - started,
        pagesProcessed: totalPages,
      },
    };
  },
};

async function fileToImageSource(file: File): Promise<HTMLCanvasElement | Blob> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "tif" || ext === "tiff") {
    const UTIF = await import("utif");
    const ab = await file.arrayBuffer();
    const ifds = UTIF.decode(ab);
    if (!ifds.length) throw new Error(`No frames in "${file.name}".`);
    UTIF.decodeImage(ab, ifds[0], ifds);
    const rgba = UTIF.toRGBA8(ifds[0]);
    const canvas = document.createElement("canvas");
    canvas.width = ifds[0].width;
    canvas.height = ifds[0].height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D unavailable.");
    const clamped = new Uint8ClampedArray(rgba.byteLength);
    clamped.set(rgba);
    ctx.putImageData(new ImageData(clamped, canvas.width, canvas.height), 0, 0);
    return canvas;
  }
  return file;
}

export const imageToTextEngine: DocumentEngine<OcrOptions> = {
  id: "image-to-text",
  async validateInput(files) {
    if (!files.length) throw new Error("Select one or more images for OCR.");
  },
  async process(files, options, ctx) {
    if (typeof document === "undefined") {
      throw new Error("Image OCR requires a browser environment.");
    }
    const started = performance.now();
    const languages =
      options.languages && options.languages.length > 0
        ? options.languages
        : ["eng"];

    ctx.onProgress({
      stage: "LOADING_ENGINE",
      percent: 20,
      message: `Loading Tesseract OCR (${languages.join("+")})...`,
    });

    const worker = await loadTesseractWorker(languages);
    const chunks: string[] = [];
    const confidences: number[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        if (ctx.signal.aborted) throw new DOMException("Cancelled", "AbortError");
        const file = files[i];
        ctx.onProgress({
          stage: "PROCESSING",
          percent: 25 + Math.round(((i + 0.5) / files.length) * 65),
          message: `Recognizing text in "${sanitizeFilename(file.name)}" (${i + 1}/${files.length})...`,
        });

        const src = await fileToImageSource(file);
        const res = await worker.recognize(src, {}, { text: true });
        confidences.push(res.data.confidence);
        chunks.push(
          `=== ${sanitizeFilename(file.name)} (confidence: ${res.data.confidence.toFixed(1)}%) ===\n${res.data.text.trim()}`
        );
      }
    } finally {
      await worker.terminate();
    }

    const fullText = chunks.join("\n\n");
    const txtBytes = new TextEncoder().encode(fullText);
    const avgConf =
      confidences.length > 0
        ? confidences.reduce((a, b) => a + b, 0) / confidences.length
        : 0;

    return {
      files: [
        {
          name:
            files.length === 1
              ? withExtension(files[0].name, "-ocr.txt")
              : "batch-ocr-text.txt",
          mimeType: "text/plain;charset=utf-8",
          bytes: txtBytes,
        },
      ],
      summary: `Extracted text from ${files.length} image(s) (avg confidence: ${avgConf.toFixed(1)}%).`,
      extraTextOutput: fullText,
      stats: {
        originalBytes: files.reduce((s, f) => s + f.size, 0),
        processedBytes: txtBytes.byteLength,
        durationMs: performance.now() - started,
      },
    };
  },
};
