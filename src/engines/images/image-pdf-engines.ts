import { PDFDocument, StandardFonts, rgb } from "@cantoo/pdf-lib";
import type { DocumentEngine, EngineOutputFile } from "@/types/engine";
import { sanitizeFilename, withExtension } from "@/lib/file-validation";
import { cleanupPdfJsDocument, openPdfJsDocument } from "@/lib/pdfjs-client";
import {
  PAPER_DIMENSIONS_PT,
  loadPdfDocument,
  readFileAsUint8Array,
  validateSingleOrMultiPdf,
  type PageOrientation,
  type PaperSizeKey,
} from "../pdf/pdf-shared";

export interface ImagesToPdfOptions {
  paperSize?: PaperSizeKey;
  orientation?: PageOrientation;
  marginPt?: number;
  jpegQuality?: number; // 0.4 .. 1.0
  addPageNumbers?: boolean;
}

function resolvePageDims(
  imgW: number,
  imgH: number,
  paperSize: PaperSizeKey,
  orientation: PageOrientation
): [number, number] {
  if (paperSize === "Fit") {
    return [imgW, imgH];
  }
  const [baseW, baseH] = PAPER_DIMENSIONS_PT[paperSize];
  const isImgLandscape = imgW > imgH;
  const wantLandscape =
    orientation === "landscape" ||
    (orientation === "auto" && isImgLandscape);
  return wantLandscape ? [baseH, baseW] : [baseW, baseH];
}

async function rasterizeSvgToPngBytes(svgText: string): Promise<{
  bytes: Uint8Array;
  width: number;
  height: number;
}> {
  if (typeof document === "undefined") {
    throw new Error("SVG rasterization requires a browser environment.");
  }
  // Strip any <script> tags or event handlers from untrusted SVG before rendering
  const sanitized = svgText
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]*)/gi, "");

  const blob = new Blob([sanitized], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Failed to render SVG image."));
      el.src = url;
    });

    const width = Math.max(1, img.naturalWidth || 1024);
    const height = Math.max(1, img.naturalHeight || 768);
    const scale = Math.min(3, Math.max(1, 1600 / Math.max(width, height)));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable.");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const pngBlob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Canvas PNG export failed."))),
        "image/png"
      )
    );
    return {
      bytes: new Uint8Array(await pngBlob.arrayBuffer()),
      width: canvas.width,
      height: canvas.height,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function rgbaToPngBytes(
  rgba: Uint8Array,
  width: number,
  height: number
): Promise<Uint8Array> {
  if (typeof document === "undefined") {
    throw new Error("RGBA conversion requires a browser Canvas context.");
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");
  const clamped = new Uint8ClampedArray(rgba.byteLength);
  clamped.set(rgba);
  const imgData = new ImageData(clamped, width, height);
  ctx.putImageData(imgData, 0, 0);

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("PNG encoding failed."))),
      "image/png"
    )
  );
  return new Uint8Array(await blob.arrayBuffer());
}

function createImagesToPdfEngine(
  id: string,
  allowedExts: string[]
): DocumentEngine<ImagesToPdfOptions> {
  return {
    id,
    async validateInput(files) {
      if (!files || files.length === 0) {
        throw new Error("Select at least one image file.");
      }
      for (const f of files) {
        const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
        if (!allowedExts.includes(ext)) {
          throw new Error(
            `"${sanitizeFilename(f.name)}" is not supported here. Expected: ${allowedExts.join(", ")}.`
          );
        }
      }
    },
    async process(files, options, ctx) {
      const started = performance.now();
      const paperSize: PaperSizeKey = options.paperSize ?? "A4";
      const orientation: PageOrientation = options.orientation ?? "auto";
      const marginPt = Math.max(0, Number(options.marginPt ?? 24));
      const addPageNumbers = Boolean(options.addPageNumbers ?? false);

      const pdfDoc = await PDFDocument.create();
      const font = addPageNumbers
        ? await pdfDoc.embedFont(StandardFonts.Helvetica)
        : null;

      for (let i = 0; i < files.length; i++) {
        if (ctx.signal.aborted) throw new DOMException("Cancelled", "AbortError");
        const file = files[i];
        const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
        ctx.onProgress({
          stage: "PROCESSING",
          percent: 25 + Math.round(((i + 0.5) / files.length) * 65),
          message: `Embedding "${sanitizeFilename(file.name)}" (${i + 1}/${files.length})...`,
        });

        const rawBytes = await readFileAsUint8Array(file);

        if (ext === "tif" || ext === "tiff") {
          const UTIF = await import("utif");
          const ifds = UTIF.decode(rawBytes.buffer);
          if (!ifds || ifds.length === 0) {
            throw new Error(`No image frames found in "${file.name}".`);
          }
          for (const ifd of ifds) {
            UTIF.decodeImage(rawBytes.buffer, ifd, ifds);
            const rgba = UTIF.toRGBA8(ifd);
            const pngBytes = await rgbaToPngBytes(rgba, ifd.width, ifd.height);
            const embedded = await pdfDoc.embedPng(pngBytes);
            addFittedImagePage(
              pdfDoc,
              embedded,
              paperSize,
              orientation,
              marginPt
            );
          }
        } else if (ext === "svg") {
          const svgText = new TextDecoder("utf-8").decode(rawBytes);
          const { bytes: pngBytes } = await rasterizeSvgToPngBytes(svgText);
          const embedded = await pdfDoc.embedPng(pngBytes);
          addFittedImagePage(
            pdfDoc,
            embedded,
            paperSize,
            orientation,
            marginPt
          );
        } else if (ext === "png") {
          const embedded = await pdfDoc.embedPng(rawBytes);
          addFittedImagePage(
            pdfDoc,
            embedded,
            paperSize,
            orientation,
            marginPt
          );
        } else {
          const embedded = await pdfDoc.embedJpg(rawBytes);
          addFittedImagePage(
            pdfDoc,
            embedded,
            paperSize,
            orientation,
            marginPt
          );
        }
      }

      const totalPages = pdfDoc.getPageCount();
      if (addPageNumbers && font) {
        for (let p = 0; p < totalPages; p++) {
          const page = pdfDoc.getPage(p);
          const { width } = page.getSize();
          const txt = `${p + 1} / ${totalPages}`;
          const tw = font.widthOfTextAtSize(txt, 10);
          page.drawText(txt, {
            x: (width - tw) / 2,
            y: 10,
            size: 10,
            font,
            color: rgb(0.3, 0.35, 0.4),
          });
        }
      }

      const outBytes = await pdfDoc.save({ useObjectStreams: true });
      const originalBytes = files.reduce((s, f) => s + f.size, 0);

      return {
        files: [
          {
            name:
              files.length === 1
                ? withExtension(files[0].name, ".pdf")
                : "images-combined.pdf",
            mimeType: "application/pdf",
            bytes: outBytes,
            pageCount: totalPages,
          },
        ],
        summary: `Converted ${files.length} image file(s) into a ${totalPages}-page PDF.`,
        stats: {
          originalBytes,
          processedBytes: outBytes.byteLength,
          durationMs: performance.now() - started,
          pagesProcessed: totalPages,
        },
      };
    },
  };
}

function addFittedImagePage(
  pdfDoc: PDFDocument,
  embedded: Awaited<ReturnType<PDFDocument["embedPng"]>>,
  paperSize: PaperSizeKey,
  orientation: PageOrientation,
  marginPt: number
) {
  const [pageW, pageH] = resolvePageDims(
    embedded.width,
    embedded.height,
    paperSize,
    orientation
  );
  const page = pdfDoc.addPage([pageW, pageH]);
  const effectiveMargin = paperSize === "Fit" ? 0 : marginPt;
  const availW = Math.max(10, pageW - effectiveMargin * 2);
  const availH = Math.max(10, pageH - effectiveMargin * 2);
  const scale = Math.min(availW / embedded.width, availH / embedded.height);
  const drawW = embedded.width * scale;
  const drawH = embedded.height * scale;

  page.drawImage(embedded, {
    x: (pageW - drawW) / 2,
    y: (pageH - drawH) / 2,
    width: drawW,
    height: drawH,
  });
}

export const jpgToPdfEngine = createImagesToPdfEngine("jpg-to-pdf", [
  "jpg",
  "jpeg",
]);
export const pngToPdfEngine = createImagesToPdfEngine("png-to-pdf", ["png"]);
export const svgToPdfEngine = createImagesToPdfEngine("svg-to-pdf", ["svg"]);
export const tiffToPdfEngine = createImagesToPdfEngine("tiff-to-pdf", [
  "tif",
  "tiff",
]);

export interface PdfToImageOptions {
  dpi?: number; // 72, 150, 200, 300
  quality?: number; // 0.5 .. 1.0 (for jpg)
}

function createPdfToRasterEngine(
  id: "pdf-to-jpg" | "pdf-to-png" | "pdf-to-tiff"
): DocumentEngine<PdfToImageOptions> {
  return {
    id,
    validateInput: validateSingleOrMultiPdf,
    async process(files, options, ctx) {
      if (typeof document === "undefined") {
        throw new Error("PDF rasterization requires a browser Canvas context.");
      }

      const started = performance.now();
      const file = files[0];
      const bytes = await readFileAsUint8Array(file);
      // Verify readability first via pdf-lib for clear encryption error if locked
      await loadPdfDocument(bytes, file.name);

      const pdfjsDoc = await openPdfJsDocument(bytes);
      const totalPages = pdfjsDoc.numPages;
      const dpi = Math.min(300, Math.max(72, Number(options.dpi ?? 150)));
      const scale = dpi / 72;
      const quality = Math.min(1, Math.max(0.4, Number(options.quality ?? 0.9)));
      const stem = withExtension(file.name, "").replace(/\.$/, "");

      const outFiles: EngineOutputFile[] = [];
      const tiffFrames: Array<{ rgba: Uint8Array; width: number; height: number }> = [];

      try {
        for (let p = 1; p <= totalPages; p++) {
          if (ctx.signal.aborted) throw new DOMException("Cancelled", "AbortError");
          ctx.onProgress({
            stage: "PROCESSING",
            percent: 25 + Math.round((p / totalPages) * 65),
            message: `Rendering page ${p} of ${totalPages} at ${dpi} DPI...`,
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

          await page.render({
            canvasContext: canvasCtx,
            canvas,
            viewport,
          }).promise;

          if (id === "pdf-to-tiff") {
            const imgData = canvasCtx.getImageData(
              0,
              0,
              canvas.width,
              canvas.height
            );
            tiffFrames.push({
              rgba: new Uint8Array(imgData.data.buffer),
              width: canvas.width,
              height: canvas.height,
            });
          } else {
            const mime = id === "pdf-to-png" ? "image/png" : "image/jpeg";
            const ext = id === "pdf-to-png" ? "png" : "jpg";
            const blob = await new Promise<Blob>((resolve, reject) =>
              canvas.toBlob(
                (b) =>
                  b ? resolve(b) : reject(new Error("Canvas export failed.")),
                mime,
                id === "pdf-to-jpg" ? quality : undefined
              )
            );
            const imgBytes = new Uint8Array(await blob.arrayBuffer());
            outFiles.push({
              name: `${stem}-page-${String(p).padStart(3, "0")}.${ext}`,
              mimeType: mime,
              bytes: imgBytes,
              width: canvas.width,
              height: canvas.height,
            });
          }

          page.cleanup();
        }
      } finally {
        await cleanupPdfJsDocument(pdfjsDoc);
      }

      if (id === "pdf-to-tiff") {
        const tiffBytes = await encodeMultiPageTiff(tiffFrames);
        outFiles.push({
          name: `${stem}.tiff`,
          mimeType: "image/tiff",
          bytes: tiffBytes,
          pageCount: tiffFrames.length,
        });
      }

      const processedBytes = outFiles.reduce(
        (s, f) => s + f.bytes.byteLength,
        0
      );

      return {
        files: outFiles,
        summary:
          id === "pdf-to-tiff"
            ? `Exported ${totalPages} page(s) into a multi-page TIFF.`
            : `Rendered ${totalPages} page(s) at ${dpi} DPI.`,
        stats: {
          originalBytes: file.size,
          processedBytes,
          durationMs: performance.now() - started,
          pagesProcessed: totalPages,
        },
      };
    },
  };
}

async function encodeMultiPageTiff(
  frames: Array<{ rgba: Uint8Array; width: number; height: number }>
): Promise<Uint8Array> {
  const UTIF = await import("utif");
  if (frames.length === 1) {
    const f = frames[0];
    return new Uint8Array(UTIF.encodeImage(f.rgba, f.width, f.height));
  }

  // Reserve a generous header region for multi-IFD tables (512 bytes per IFD is ample)
  const headerReserve = Math.max(2048, frames.length * 512);
  let dataOffset = headerReserve;
  const ifds: Array<Record<string, unknown>> = [];

  for (const frame of frames) {
    const byteCount = frame.width * frame.height * 4;
    ifds.push({
      t256: [frame.width],
      t257: [frame.height],
      t258: [8, 8, 8, 8],
      t259: [1],
      t262: [2],
      t273: [dataOffset],
      t277: [4],
      t278: [frame.height],
      t279: [byteCount],
      t282: [1],
      t283: [1],
      t284: [1],
      t286: [0],
      t287: [0],
      t296: [1],
      t305: ["LocalDoc Studio (UTIF)"],
      t338: [1],
    });
    dataOffset += byteCount;
  }

  const encodedIfds = new Uint8Array(UTIF.encode(ifds));
  if (encodedIfds.byteLength > headerReserve) {
    throw new Error("TIFF IFD header exceeded reserved space.");
  }

  const output = new Uint8Array(dataOffset);
  output.set(encodedIfds, 0);

  let writePos = headerReserve;
  for (const frame of frames) {
    output.set(frame.rgba, writePos);
    writePos += frame.rgba.byteLength;
  }

  return output;
}

export const pdfToJpgEngine = createPdfToRasterEngine("pdf-to-jpg");
export const pdfToPngEngine = createPdfToRasterEngine("pdf-to-png");
export const pdfToTiffEngine = createPdfToRasterEngine("pdf-to-tiff");
