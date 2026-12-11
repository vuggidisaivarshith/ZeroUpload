import { registerEngine } from "./registry";

let initialized = false;

/**
 * Registers all verified client-side document processing engines lazily.
 * Dynamic imports keep initial bundle size small until a user runs a specific tool.
 */
export function ensureEnginesRegistered(): void {
  if (initialized) return;
  initialized = true;

  // Phase 2: Core PDF organization
  registerEngine("merge-pdf", async () =>
    (await import("./pdf/organize-engines")).mergePdfEngine
  );
  registerEngine("split-pdf", async () =>
    (await import("./pdf/organize-engines")).splitPdfEngine
  );
  registerEngine("extract-pages", async () =>
    (await import("./pdf/organize-engines")).extractPagesEngine
  );
  registerEngine("delete-pages", async () =>
    (await import("./pdf/organize-engines")).deletePagesEngine
  );
  registerEngine("reorder-pages", async () =>
    (await import("./pdf/organize-engines")).reorderPagesEngine
  );
  registerEngine("reverse-pdf", async () =>
    (await import("./pdf/organize-engines")).reversePdfEngine
  );
  registerEngine("rotate-pdf", async () =>
    (await import("./pdf/organize-engines")).rotatePdfEngine
  );
  registerEngine("organize-pdf", async () =>
    (await import("./pdf/organize-engines")).organizePdfEngine
  );
  registerEngine("duplicate-pages", async () =>
    (await import("./pdf/organize-engines")).duplicatePagesEngine
  );
  registerEngine("crop-pdf", async () =>
    (await import("./pdf/organize-engines")).cropPdfEngine
  );
  registerEngine("insert-pages", async () =>
    (await import("./pdf/organize-engines")).insertPagesEngine
  );
  registerEngine("replace-pages", async () =>
    (await import("./pdf/organize-engines")).replacePagesEngine
  );
  registerEngine("add-blank-pages", async () =>
    (await import("./pdf/organize-engines")).addBlankPagesEngine
  );

  // Phase 2: Watermarks, page numbers, headers/footers
  registerEngine("add-watermark", async () =>
    (await import("./pdf/stamp-engines")).addWatermarkEngine
  );
  registerEngine("add-page-numbers", async () =>
    (await import("./pdf/stamp-engines")).addPageNumbersEngine
  );
  registerEngine("headers-footers", async () =>
    (await import("./pdf/stamp-engines")).headersFootersEngine
  );

  // Phase 2: Image <-> PDF
  registerEngine("jpg-to-pdf", async () =>
    (await import("./images/image-pdf-engines")).jpgToPdfEngine
  );
  registerEngine("png-to-pdf", async () =>
    (await import("./images/image-pdf-engines")).pngToPdfEngine
  );
  registerEngine("svg-to-pdf", async () =>
    (await import("./images/image-pdf-engines")).svgToPdfEngine
  );
  registerEngine("tiff-to-pdf", async () =>
    (await import("./images/image-pdf-engines")).tiffToPdfEngine
  );
  registerEngine("pdf-to-jpg", async () =>
    (await import("./images/image-pdf-engines")).pdfToJpgEngine
  );
  registerEngine("pdf-to-png", async () =>
    (await import("./images/image-pdf-engines")).pdfToPngEngine
  );
  registerEngine("pdf-to-tiff", async () =>
    (await import("./images/image-pdf-engines")).pdfToTiffEngine
  );

  // Phase 3: Compression, repair & security
  registerEngine("compress-pdf", async () =>
    (await import("./compression/compress-engines")).compressPdfEngine
  );
  registerEngine("optimize-pdf-images", async () =>
    (await import("./compression/compress-engines")).optimizePdfImagesEngine
  );
  registerEngine("repair-pdf", async () =>
    (await import("./compression/compress-engines")).repairPdfEngine
  );
  registerEngine("protect-pdf", async () =>
    (await import("./security/security-engines")).protectPdfEngine
  );
  registerEngine("unlock-pdf", async () =>
    (await import("./security/security-engines")).unlockPdfEngine
  );
  registerEngine("remove-metadata", async () =>
    (await import("./security/security-engines")).removeMetadataEngine
  );
  registerEngine("security-inspector", async () =>
    (await import("./security/security-engines")).securityInspectorEngine
  );
  registerEngine("metadata-viewer", async () =>
    (await import("./security/security-engines")).metadataViewerEngine
  );

  // Phase 4: PDF -> Other formats
  registerEngine("pdf-to-word", async () =>
    (await import("./pdf/pdf-export-engines")).pdfToWordEngine
  );
  registerEngine("pdf-to-excel", async () =>
    (await import("./pdf/pdf-export-engines")).pdfToExcelEngine
  );
  registerEngine("pdf-to-pptx", async () =>
    (await import("./pdf/pdf-export-engines")).pdfToPptxEngine
  );
  registerEngine("pdf-to-txt", async () =>
    (await import("./pdf/pdf-export-engines")).pdfToTxtEngine
  );
  registerEngine("pdf-to-html", async () =>
    (await import("./pdf/pdf-export-engines")).pdfToHtmlEngine
  );
  registerEngine("pdf-to-rtf", async () =>
    (await import("./pdf/pdf-export-engines")).pdfToRtfEngine
  );
  registerEngine("pdf-to-markdown", async () =>
    (await import("./pdf/pdf-export-engines")).pdfToMarkdownEngine
  );
  registerEngine("pdf-to-csv", async () =>
    (await import("./pdf/pdf-export-engines")).pdfToCsvEngine
  );
  registerEngine("pdf-to-pdfa", async () =>
    (await import("./pdf/pdf-export-engines")).pdfToPdfAEngine
  );

  // Phase 4: Office & Document formats -> PDF
  registerEngine("word-to-pdf", async () =>
    (await import("./word/office-to-pdf-engines")).wordToPdfEngine
  );
  registerEngine("txt-to-pdf", async () =>
    (await import("./word/office-to-pdf-engines")).txtToPdfEngine
  );
  registerEngine("html-to-pdf", async () =>
    (await import("./word/office-to-pdf-engines")).htmlToPdfEngine
  );
  registerEngine("rtf-to-pdf", async () =>
    (await import("./word/office-to-pdf-engines")).rtfToPdfEngine
  );
  registerEngine("epub-to-pdf", async () =>
    (await import("./word/office-to-pdf-engines")).epubToPdfEngine
  );
  registerEngine("excel-to-pdf", async () =>
    (await import("./excel/excel-to-pdf-engines")).excelToPdfEngine
  );
  registerEngine("csv-to-pdf", async () =>
    (await import("./excel/excel-to-pdf-engines")).csvToPdfEngine
  );
  registerEngine("ppt-to-pdf", async () =>
    (await import("./powerpoint/pptx-to-pdf-engine")).pptToPdfEngine
  );

  // Phase 5: Editor, forms, redaction, compare
  registerEngine("edit-pdf", async () =>
    (await import("./editor/pdf-editor-engine")).pdfEditorEngine
  );
  registerEngine("pdf-forms", async () =>
    (await import("./editor/pdf-forms-engine")).pdfFormsEngine
  );
  registerEngine("redact-pdf", async () =>
    (await import("./security/redact-engine")).redactPdfEngine
  );
  registerEngine("compare-pdf", async () =>
    (await import("./pdf/compare-engine")).comparePdfEngine
  );

  // Phase 6: OCR, extraction & additional tools
  registerEngine("ocr-pdf", async () =>
    (await import("./ocr/ocr-engines")).ocrPdfEngine
  );
  registerEngine("image-to-text", async () =>
    (await import("./ocr/ocr-engines")).imageToTextEngine
  );
  registerEngine("extract-text", async () =>
    (await import("./pdf/extract-engines")).extractTextEngine
  );
  registerEngine("extract-images", async () =>
    (await import("./pdf/extract-engines")).extractImagesEngine
  );
  registerEngine("extract-tables", async () =>
    (await import("./pdf/extract-engines")).extractTablesEngine
  );
  registerEngine("summarize-pdf", async () =>
    (await import("./additional/additional-engines")).summarizePdfEngine
  );
  registerEngine("translate-pdf", async () =>
    (await import("./additional/additional-engines")).translatePdfEngine
  );
}

/**
 * Preloads core PDF, image, compression, and security engine chunks so the
 * Service Worker caches their dynamic JS bundles before going offline.
 */
export async function preloadCoreOfflineEngines(): Promise<void> {
  await Promise.all([
    import("./pdf/organize-engines"),
    import("./pdf/stamp-engines"),
    import("./images/image-pdf-engines"),
    import("./compression/compress-engines"),
    import("./security/security-engines"),
    import("./security/redact-engine"),
    import("./editor/pdf-editor-engine"),
    import("./editor/pdf-forms-engine"),
    import("./pdf/compare-engine"),
    import("./pdf/pdf-export-engines"),
    import("./pdf/extract-engines"),
    import("./word/office-to-pdf-engines"),
    import("./excel/excel-to-pdf-engines"),
    import("./powerpoint/pptx-to-pdf-engine"),
    import("./ocr/ocr-engines"),
    import("./additional/additional-engines"),
    // Also preload dynamic library chunks used inside engine process() calls
    import("pdfjs-dist"),
    import("jszip"),
    import("docx"),
    import("mammoth"),
    import("exceljs"),
    import("pptxgenjs"),
    import("tesseract.js"),
    import("utif"),
    import("diff"),
  ]);
}
