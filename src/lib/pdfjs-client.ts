export type PdfJsModule = typeof import("pdfjs-dist");

let cachedPdfJs: PdfJsModule | null = null;

/**
 * Lazily loads PDF.js:
 * - In browser: uses standard build + same-origin /workers/pdf.worker.min.mjs for offline PWA.
 * - In Node (Vitest): uses pdfjs-dist legacy build for reliable headless verification.
 */
export async function getPdfJs(): Promise<PdfJsModule> {
  if (cachedPdfJs) return cachedPdfJs;

  if (typeof window === "undefined") {
    const legacy = (await import(
      "pdfjs-dist/legacy/build/pdf.mjs"
    )) as unknown as PdfJsModule;
    cachedPdfJs = legacy;
    return legacy;
  }

  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/workers/pdf.worker.min.mjs";
  cachedPdfJs = pdfjs;
  return pdfjs;
}

export async function openPdfJsDocument(bytes: Uint8Array, password?: string) {
  const pdfjs = await getPdfJs();
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);

  const loadingTask = pdfjs.getDocument({
    data: copy,
    password,
    useWorkerFetch: false,
    standardFontDataUrl:
      typeof window !== "undefined" ? "/standard_fonts/" : undefined,
  });

  return loadingTask.promise;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function cleanupPdfJsDocument(doc: any): Promise<void> {
  if (!doc) return;
  try {
    if (typeof doc.destroy === "function") {
      await doc.destroy();
    } else if (typeof doc.cleanup === "function") {
      await doc.cleanup();
    }
  } catch {
    // Ignore cleanup errors during teardown
  }
}
