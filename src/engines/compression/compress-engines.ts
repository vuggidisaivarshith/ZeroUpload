import { PDFDocument, PDFName } from "@cantoo/pdf-lib";
import type { DocumentEngine } from "@/types/engine";
import { withExtension } from "@/lib/file-validation";
import { cleanupPdfJsDocument, openPdfJsDocument } from "@/lib/pdfjs-client";
import {
  loadPdfDocument,
  readFileAsUint8Array,
  validateSingleOrMultiPdf,
} from "../pdf/pdf-shared";

export type CompressionLevel = "low" | "recommended" | "high";

export interface CompressPdfOptions {
  level?: CompressionLevel;
  stripMetadata?: boolean;
  dpi?: number;
  jpegQuality?: number;
}

function stripAllMetadataFromDoc(doc: PDFDocument): void {
  doc.setTitle("");
  doc.setAuthor("");
  doc.setSubject("");
  doc.setKeywords([]);
  doc.setProducer("");
  doc.setCreator("");
  // Remove XMP metadata stream if present on Catalog
  try {
    doc.catalog.delete(PDFName.of("Metadata"));
  } catch {
    // Ignore if absent
  }
}

async function rasterizePdfWithDpi(
  bytes: Uint8Array,
  dpi: number,
  jpegQuality: number,
  onPageProgress?: (page: number, total: number) => void,
  signal?: AbortSignal
): Promise<{ outBytes: Uint8Array; pageCount: number }> {
  if (typeof document === "undefined") {
    throw new Error(
      "Raster image optimization requires a browser Canvas context."
    );
  }
  const pdfjsDoc = await openPdfJsDocument(bytes);
  const totalPages = pdfjsDoc.numPages;
  const outDoc = await PDFDocument.create();
  const scale = dpi / 72;

  try {
    for (let p = 1; p <= totalPages; p++) {
      if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
      onPageProgress?.(p, totalPages);

      const page = await pdfjsDoc.getPage(p);
      const baseViewport = page.getViewport({ scale: 1 });
      const renderViewport = page.getViewport({ scale });

      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(renderViewport.width));
      canvas.height = Math.max(1, Math.round(renderViewport.height));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D context unavailable.");

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({
        canvasContext: ctx,
        canvas,
        viewport: renderViewport,
      }).promise;

      const jpgBlob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("JPEG encode failed."))),
          "image/jpeg",
          jpegQuality
        )
      );
      const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
      const embedded = await outDoc.embedJpg(jpgBytes);

      const outPage = outDoc.addPage([baseViewport.width, baseViewport.height]);
      outPage.drawImage(embedded, {
        x: 0,
        y: 0,
        width: baseViewport.width,
        height: baseViewport.height,
      });

      page.cleanup();
    }
  } finally {
    await cleanupPdfJsDocument(pdfjsDoc);
  }

  const outBytes = await outDoc.save({ useObjectStreams: true });
  return { outBytes, pageCount: totalPages };
}

export const compressPdfEngine: DocumentEngine<CompressPdfOptions> = {
  id: "compress-pdf",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const level: CompressionLevel = options.level ?? "recommended";
    const stripMetadata = options.stripMetadata ?? true;

    const outFiles = [];
    const warnings: string[] = [];
    let totalOriginal = 0;
    let totalProcessed = 0;
    let totalPages = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      totalOriginal += file.size;
      const bytes = await readFileAsUint8Array(file);
      const srcDoc = await loadPdfDocument(bytes, file.name);
      const pageCount = srcDoc.getPageCount();
      totalPages += pageCount;

      ctx.onProgress({
        stage: "PROCESSING",
        percent: 25 + Math.round(((i + 0.3) / files.length) * 60),
        message: `Optimizing "${file.name}" (${level} compression)...`,
      });

      // Structural lossless pass: clean copy + object streams + optional metadata removal
      const cleanDoc = await PDFDocument.create();
      const copied = await cleanDoc.copyPages(srcDoc, srcDoc.getPageIndices());
      copied.forEach((p) => cleanDoc.addPage(p));
      if (stripMetadata) {
        stripAllMetadataFromDoc(cleanDoc);
      }
      const structuralBytes = await cleanDoc.save({
        useObjectStreams: true,
        addDefaultPage: false,
      });

      let chosenBytes: Uint8Array = structuralBytes;

      if (level !== "low" && typeof document !== "undefined") {
        const dpi = level === "high" ? 110 : 150;
        const quality = level === "high" ? 0.58 : 0.78;
        try {
          const raster = await rasterizePdfWithDpi(
            bytes,
            dpi,
            quality,
            (p, t) =>
              ctx.onProgress({
                stage: "PROCESSING",
                percent: 35 + Math.round((p / t) * 55),
                message: `Optimizing page ${p} of ${t} (${level})...`,
              }),
            ctx.signal
          );
          if (raster.outBytes.byteLength < chosenBytes.byteLength) {
            chosenBytes = raster.outBytes;
          }
        } catch {
          // Fall back to structural compression if raster optimization fails
        }
      }

      if (chosenBytes.byteLength >= bytes.byteLength) {
        chosenBytes = bytes;
        warnings.push(
          `"${file.name}" is already compact (${bytes.byteLength} bytes); keeping original bytes to avoid inflating file size.`
        );
      }

      totalProcessed += chosenBytes.byteLength;
      outFiles.push({
        name: withExtension(file.name, "-compressed.pdf"),
        mimeType: "application/pdf",
        bytes: chosenBytes,
        pageCount,
      });
    }

    const reductionPercent =
      totalOriginal > 0
        ? ((totalOriginal - totalProcessed) / totalOriginal) * 100
        : 0;

    return {
      files: outFiles,
      summary:
        reductionPercent > 0
          ? `Compressed ${files.length} PDF(s) by ${reductionPercent.toFixed(1)}% (${level} preset).`
          : `Input PDF(s) were already optimally compressed (0% reduction).`,
      warnings: warnings.length > 0 ? warnings : undefined,
      stats: {
        originalBytes: totalOriginal,
        processedBytes: totalProcessed,
        reductionPercent,
        durationMs: performance.now() - started,
        pagesProcessed: totalPages,
      },
    };
  },
};

export const optimizePdfImagesEngine: DocumentEngine<CompressPdfOptions> = {
  id: "optimize-pdf-images",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    await loadPdfDocument(bytes, file.name);

    const dpi = Math.min(250, Math.max(72, Number(options.dpi ?? 150)));
    const quality = Math.min(
      0.95,
      Math.max(0.4, Number(options.jpegQuality ?? 0.75))
    );

    const { outBytes, pageCount } = await rasterizePdfWithDpi(
      bytes,
      dpi,
      quality,
      (p, t) =>
        ctx.onProgress({
          stage: "PROCESSING",
          percent: 25 + Math.round((p / t) * 65),
          message: `Re-encoding page ${p} of ${t} at ${dpi} DPI...`,
        }),
      ctx.signal
    );

    const warnings: string[] = [];
    const finalBytes =
      outBytes.byteLength >= bytes.byteLength ? bytes : outBytes;
    if (outBytes.byteLength >= bytes.byteLength) {
      warnings.push(
        `Re-encoding at ${dpi} DPI did not shrink "${file.name}"; original bytes preserved to prevent size inflation.`
      );
    }

    const reductionPercent =
      bytes.byteLength > 0
        ? ((bytes.byteLength - finalBytes.byteLength) / bytes.byteLength) * 100
        : 0;

    return {
      files: [
        {
          name: withExtension(file.name, "-optimized.pdf"),
          mimeType: "application/pdf",
          bytes: finalBytes,
          pageCount,
        },
      ],
      summary:
        reductionPercent > 0
          ? `Optimized PDF images at ${dpi} DPI (${reductionPercent.toFixed(1)}% smaller).`
          : `Original PDF was already smaller than ${dpi} DPI re-encoding.`,
      warnings: warnings.length > 0 ? warnings : undefined,
      stats: {
        originalBytes: bytes.byteLength,
        processedBytes: finalBytes.byteLength,
        reductionPercent,
        durationMs: performance.now() - started,
        pagesProcessed: pageCount,
      },
    };
  },
};

export const repairPdfEngine: DocumentEngine<Record<string, unknown>> = {
  id: "repair-pdf",
  validateInput: validateSingleOrMultiPdf,
  async process(files, _options, ctx) {
    const started = performance.now();
    const file = files[0];
    let bytes = await readFileAsUint8Array(file);

    // Trim leading garbage bytes before %PDF-
    const headerSlice = new TextDecoder("latin1").decode(
      bytes.subarray(0, Math.min(bytes.length, 2048))
    );
    const pdfStartIdx = headerSlice.indexOf("%PDF-");
    if (pdfStartIdx > 0) {
      bytes = bytes.subarray(pdfStartIdx);
    }

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 45,
      message: "Attempting structural PDF recovery...",
    });

    const warnings: string[] = [];
    try {
      const src = await PDFDocument.load(bytes, {
        ignoreEncryption: false,
        throwOnInvalidObject: false,
        updateMetadata: false,
      });
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(src, src.getPageIndices());
      copied.forEach((p) => outDoc.addPage(p));
      const outBytes = await outDoc.save({ useObjectStreams: true });
      return {
        files: [
          {
            name: withExtension(file.name, "-repaired.pdf"),
            mimeType: "application/pdf",
            bytes: outBytes,
            pageCount: outDoc.getPageCount(),
          },
        ],
        summary: `Rebuilt PDF cross-reference table and recovered ${outDoc.getPageCount()} page(s).`,
        stats: {
          originalBytes: file.size,
          processedBytes: outBytes.byteLength,
          durationMs: performance.now() - started,
          pagesProcessed: outDoc.getPageCount(),
        },
      };
    } catch (primaryErr) {
      if (typeof document === "undefined") {
        throw new Error(
          `Structural PDF repair failed: ${primaryErr instanceof Error ? primaryErr.message : "corrupted streams"}.`
        );
      }
      warnings.push(
        "Primary object-tree repair failed; falling back to tolerant PDF.js page-stream raster recovery."
      );
      const { outBytes, pageCount } = await rasterizePdfWithDpi(
        bytes,
        150,
        0.9,
        (p, t) =>
          ctx.onProgress({
            stage: "PROCESSING",
            percent: 50 + Math.round((p / t) * 40),
            message: `Recovering page ${p} of ${t}...`,
          }),
        ctx.signal
      );
      return {
        files: [
          {
            name: withExtension(file.name, "-recovered.pdf"),
            mimeType: "application/pdf",
            bytes: outBytes,
            pageCount,
          },
        ],
        summary: `Recovered ${pageCount} readable page(s) via tolerant page reconstruction.`,
        warnings,
        stats: {
          originalBytes: file.size,
          processedBytes: outBytes.byteLength,
          durationMs: performance.now() - started,
          pagesProcessed: pageCount,
        },
      };
    }
  },
};
