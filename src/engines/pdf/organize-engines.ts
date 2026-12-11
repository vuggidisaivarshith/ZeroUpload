import { PDFDocument, degrees } from "@cantoo/pdf-lib";
import type { DocumentEngine } from "@/types/engine";
import { withExtension, sanitizeFilename } from "@/lib/file-validation";
import {
  parsePageRangesToZeroBased,
  parseSplitGroups,
} from "@/lib/page-ranges";
import {
  PAPER_DIMENSIONS_PT,
  loadPdfDocument,
  readFileAsUint8Array,
  validateSingleOrMultiPdf,
  type PaperSizeKey,
} from "./pdf-shared";

export const mergePdfEngine: DocumentEngine<Record<string, unknown>> = {
  id: "merge-pdf",
  async validateInput(files) {
    await validateSingleOrMultiPdf(files);
    if (files.length < 2) {
      throw new Error("Select at least 2 PDF files to merge.");
    }
  },
  async process(files, _options, ctx) {
    const started = performance.now();
    const merged = await PDFDocument.create();
    let totalPages = 0;

    for (let i = 0; i < files.length; i++) {
      if (ctx.signal.aborted) throw new DOMException("Cancelled", "AbortError");
      const file = files[i];
      ctx.onProgress({
        stage: "PROCESSING",
        percent: 25 + Math.round(((i + 0.5) / files.length) * 65),
        message: `Merging "${sanitizeFilename(file.name)}" (${i + 1}/${files.length})...`,
        currentFileIndex: i,
        totalFiles: files.length,
      });

      const bytes = await readFileAsUint8Array(file);
      const src = await loadPdfDocument(bytes, file.name);
      const indices = src.getPageIndices();
      const copied = await merged.copyPages(src, indices);
      for (const page of copied) {
        merged.addPage(page);
      }
      totalPages += indices.length;
    }

    const outBytes = await merged.save({ useObjectStreams: true });
    const originalBytes = files.reduce((s, f) => s + f.size, 0);

    return {
      files: [
        {
          name: "merged-document.pdf",
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: totalPages,
        },
      ],
      summary: `Merged ${files.length} PDF files (${totalPages} total pages).`,
      stats: {
        originalBytes,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: totalPages,
      },
    };
  },
};

export interface SplitPdfOptions {
  mode?: "every-page" | "interval" | "ranges";
  interval?: number;
  ranges?: string;
}

export const splitPdfEngine: DocumentEngine<SplitPdfOptions> = {
  id: "split-pdf",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    const src = await loadPdfDocument(bytes, file.name);
    const total = src.getPageCount();
    const mode = options.mode ?? "every-page";

    let groups: number[][] = [];
    if (mode === "every-page") {
      groups = Array.from({ length: total }, (_, i) => [i]);
    } else if (mode === "interval") {
      const step = Math.max(1, Number(options.interval ?? 1));
      for (let i = 0; i < total; i += step) {
        const chunk: number[] = [];
        for (let j = i; j < Math.min(total, i + step); j++) chunk.push(j);
        groups.push(chunk);
      }
    } else {
      groups = parseSplitGroups(String(options.ranges ?? "1"), total);
    }

    const outputs = [];
    const stem = withExtension(file.name, "").replace(/\.$/, "");

    for (let g = 0; g < groups.length; g++) {
      if (ctx.signal.aborted) throw new DOMException("Cancelled", "AbortError");
      ctx.onProgress({
        stage: "PROCESSING",
        percent: 25 + Math.round(((g + 1) / groups.length) * 65),
        message: `Building split file ${g + 1} of ${groups.length}...`,
      });
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(src, groups[g]);
      copied.forEach((p) => outDoc.addPage(p));
      const outBytes = await outDoc.save({ useObjectStreams: true });
      const firstPage = groups[g][0] + 1;
      const lastPage = groups[g][groups[g].length - 1] + 1;
      const label =
        firstPage === lastPage ? `p${firstPage}` : `p${firstPage}-${lastPage}`;
      outputs.push({
        name: `${stem}-${label}.pdf`,
        mimeType: "application/pdf",
        bytes: outBytes,
        pageCount: groups[g].length,
      });
    }

    return {
      files: outputs,
      summary: `Split ${total} pages into ${outputs.length} PDF file(s).`,
      stats: {
        originalBytes: file.size,
        processedBytes: outputs.reduce((s, o) => s + o.bytes.byteLength, 0),
        durationMs: performance.now() - started,
        pagesProcessed: total,
      },
    };
  },
};

export interface PageRangeOptions {
  ranges?: string;
}

export const extractPagesEngine: DocumentEngine<PageRangeOptions> = {
  id: "extract-pages",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    const src = await loadPdfDocument(bytes, file.name);
    const total = src.getPageCount();
    const indices = parsePageRangesToZeroBased(
      String(options.ranges ?? "1"),
      total,
      { deduplicate: true }
    );

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 60,
      message: `Extracting ${indices.length} page(s)...`,
    });

    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(src, indices);
    copied.forEach((p) => outDoc.addPage(p));
    const outBytes = await outDoc.save({ useObjectStreams: true });

    return {
      files: [
        {
          name: withExtension(file.name, "-extracted.pdf"),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: indices.length,
        },
      ],
      summary: `Extracted ${indices.length} of ${total} page(s).`,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: indices.length,
      },
    };
  },
};

export const deletePagesEngine: DocumentEngine<PageRangeOptions> = {
  id: "delete-pages",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    const src = await loadPdfDocument(bytes, file.name);
    const total = src.getPageCount();
    const toDelete = new Set(
      parsePageRangesToZeroBased(String(options.ranges ?? ""), total, {
        deduplicate: true,
      })
    );

    const keepIndices = src
      .getPageIndices()
      .filter((idx) => !toDelete.has(idx));
    if (keepIndices.length === 0) {
      throw new Error(
        "Cannot delete every page in the PDF. At least 1 page must remain."
      );
    }

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 65,
      message: `Removing ${toDelete.size} page(s)...`,
    });

    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(src, keepIndices);
    copied.forEach((p) => outDoc.addPage(p));
    const outBytes = await outDoc.save({ useObjectStreams: true });

    return {
      files: [
        {
          name: withExtension(file.name, "-trimmed.pdf"),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: keepIndices.length,
        },
      ],
      summary: `Removed ${toDelete.size} page(s); ${keepIndices.length} page(s) kept.`,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: keepIndices.length,
      },
    };
  },
};

export interface ReorderOptions {
  order?: string; // 1-based comma-separated sequence e.g. "3, 1, 2"
  orderIndices?: number[]; // 0-based explicit array
}

export const reorderPagesEngine: DocumentEngine<ReorderOptions> = {
  id: "reorder-pages",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    const src = await loadPdfDocument(bytes, file.name);
    const total = src.getPageCount();

    const indices =
      options.orderIndices && options.orderIndices.length > 0
        ? options.orderIndices
        : parsePageRangesToZeroBased(String(options.order ?? "all"), total, {
            deduplicate: false,
          });

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 65,
      message: `Reordering ${indices.length} page(s)...`,
    });

    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(src, indices);
    copied.forEach((p) => outDoc.addPage(p));
    const outBytes = await outDoc.save({ useObjectStreams: true });

    return {
      files: [
        {
          name: withExtension(file.name, "-reordered.pdf"),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: indices.length,
        },
      ],
      summary: `Saved ${indices.length} page(s) in updated sequence.`,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: indices.length,
      },
    };
  },
};

export const reversePdfEngine: DocumentEngine<Record<string, unknown>> = {
  id: "reverse-pdf",
  validateInput: validateSingleOrMultiPdf,
  async process(files, _options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    const src = await loadPdfDocument(bytes, file.name);
    const reversed = [...src.getPageIndices()].reverse();

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 65,
      message: `Reversing ${reversed.length} page(s)...`,
    });

    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(src, reversed);
    copied.forEach((p) => outDoc.addPage(p));
    const outBytes = await outDoc.save({ useObjectStreams: true });

    return {
      files: [
        {
          name: withExtension(file.name, "-reversed.pdf"),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: reversed.length,
        },
      ],
      summary: `Reversed all ${reversed.length} pages.`,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: reversed.length,
      },
    };
  },
};

export interface RotateOptions {
  angle?: 90 | 180 | 270;
  ranges?: string;
}

export const rotatePdfEngine: DocumentEngine<RotateOptions> = {
  id: "rotate-pdf",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    const doc = await loadPdfDocument(bytes, file.name);
    const total = doc.getPageCount();
    const angle = Number(options.angle ?? 90);
    const targetIndices = new Set(
      parsePageRangesToZeroBased(String(options.ranges ?? "all"), total, {
        deduplicate: true,
      })
    );

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 60,
      message: `Rotating ${targetIndices.size} page(s) by ${angle}°...`,
    });

    for (const idx of targetIndices) {
      const page = doc.getPage(idx);
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + angle) % 360));
    }

    const outBytes = await doc.save({ useObjectStreams: true });

    return {
      files: [
        {
          name: withExtension(file.name, "-rotated.pdf"),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: total,
        },
      ],
      summary: `Rotated ${targetIndices.size} page(s) by ${angle}°.`,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: total,
      },
    };
  },
};

export interface OrganizePageInstruction {
  fileIndex: number;
  pageIndex: number;
  rotationDelta: number;
}

export interface OrganizePdfOptions {
  plan?: OrganizePageInstruction[];
}

export const organizePdfEngine: DocumentEngine<OrganizePdfOptions> = {
  id: "organize-pdf",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const docs: PDFDocument[] = [];
    for (let i = 0; i < files.length; i++) {
      const bytes = await readFileAsUint8Array(files[i]);
      docs.push(await loadPdfDocument(bytes, files[i].name));
    }

    const plan: OrganizePageInstruction[] =
      options.plan && options.plan.length > 0
        ? options.plan
        : docs.flatMap((doc, fileIndex) =>
            doc.getPageIndices().map((pageIndex) => ({
              fileIndex,
              pageIndex,
              rotationDelta: 0,
            }))
          );

    if (plan.length === 0) {
      throw new Error("At least 1 page must remain in the organized PDF.");
    }

    const outDoc = await PDFDocument.create();
    for (let i = 0; i < plan.length; i++) {
      if (ctx.signal.aborted) throw new DOMException("Cancelled", "AbortError");
      const item = plan[i];
      const src = docs[item.fileIndex];
      if (!src) throw new Error("Invalid source document index in organize plan.");
      const [copied] = await outDoc.copyPages(src, [item.pageIndex]);
      if (item.rotationDelta % 360 !== 0) {
        const cur = copied.getRotation().angle;
        copied.setRotation(degrees((cur + item.rotationDelta + 360) % 360));
      }
      outDoc.addPage(copied);
      if (i % 10 === 0) {
        ctx.onProgress({
          stage: "PROCESSING",
          percent: 30 + Math.round(((i + 1) / plan.length) * 60),
          message: `Assembling page ${i + 1} of ${plan.length}...`,
        });
      }
    }

    const outBytes = await outDoc.save({ useObjectStreams: true });
    const originalBytes = files.reduce((s, f) => s + f.size, 0);

    return {
      files: [
        {
          name: withExtension(files[0].name, "-organized.pdf"),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: plan.length,
        },
      ],
      summary: `Organized ${plan.length} final page(s).`,
      stats: {
        originalBytes,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: plan.length,
      },
    };
  },
};

export interface DuplicatePagesOptions {
  ranges?: string;
  copies?: number;
  placement?: "inline" | "end";
}

export const duplicatePagesEngine: DocumentEngine<DuplicatePagesOptions> = {
  id: "duplicate-pages",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    const src = await loadPdfDocument(bytes, file.name);
    const total = src.getPageCount();
    const copies = Math.min(20, Math.max(1, Number(options.copies ?? 1)));
    const targets = parsePageRangesToZeroBased(
      String(options.ranges ?? "1"),
      total,
      { deduplicate: true }
    );
    const targetSet = new Set(targets);
    const placement = options.placement ?? "inline";

    const finalIndices: number[] = [];
    if (placement === "inline") {
      for (let i = 0; i < total; i++) {
        finalIndices.push(i);
        if (targetSet.has(i)) {
          for (let c = 0; c < copies; c++) finalIndices.push(i);
        }
      }
    } else {
      for (let i = 0; i < total; i++) finalIndices.push(i);
      for (const t of targets) {
        for (let c = 0; c < copies; c++) finalIndices.push(t);
      }
    }

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 65,
      message: `Duplicating ${targets.length} page(s)...`,
    });

    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(src, finalIndices);
    copied.forEach((p) => outDoc.addPage(p));
    const outBytes = await outDoc.save({ useObjectStreams: true });

    return {
      files: [
        {
          name: withExtension(file.name, "-duplicated.pdf"),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: finalIndices.length,
        },
      ],
      summary: `Created ${finalIndices.length} total pages (added ${finalIndices.length - total} duplicate page(s)).`,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: finalIndices.length,
      },
    };
  },
};

export interface CropPdfOptions {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
  ranges?: string;
}

export const cropPdfEngine: DocumentEngine<CropPdfOptions> = {
  id: "crop-pdf",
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

    const top = Math.max(0, Number(options.top ?? 24));
    const right = Math.max(0, Number(options.right ?? 24));
    const bottom = Math.max(0, Number(options.bottom ?? 24));
    const left = Math.max(0, Number(options.left ?? 24));

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 65,
      message: `Cropping ${indices.length} page(s)...`,
    });

    for (const idx of indices) {
      const page = doc.getPage(idx);
      const box = page.getCropBox() || page.getMediaBox();
      const newWidth = box.width - left - right;
      const newHeight = box.height - top - bottom;
      if (newWidth <= 10 || newHeight <= 10) {
        throw new Error(
          `Crop margins exceed page ${idx + 1} dimensions (${Math.round(box.width)}×${Math.round(box.height)} pt).`
        );
      }
      page.setCropBox(box.x + left, box.y + bottom, newWidth, newHeight);
    }

    const outBytes = await doc.save({ useObjectStreams: true });

    return {
      files: [
        {
          name: withExtension(file.name, "-cropped.pdf"),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: total,
        },
      ],
      summary: `Applied crop box (${top}/${right}/${bottom}/${left} pt) to ${indices.length} page(s).`,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: total,
      },
    };
  },
};

export interface InsertPagesOptions {
  afterPage?: number; // 0 = before page 1
  insertRanges?: string;
}

export const insertPagesEngine: DocumentEngine<InsertPagesOptions> = {
  id: "insert-pages",
  async validateInput(files) {
    await validateSingleOrMultiPdf(files);
    if (files.length < 2) {
      throw new Error("Select the base PDF first and the PDF to insert second.");
    }
  },
  async process(files, options, ctx) {
    const started = performance.now();
    const baseBytes = await readFileAsUint8Array(files[0]);
    const insertBytes = await readFileAsUint8Array(files[1]);
    const baseDoc = await loadPdfDocument(baseBytes, files[0].name);
    const insertDoc = await loadPdfDocument(insertBytes, files[1].name);

    const baseCount = baseDoc.getPageCount();
    const afterPage = Math.min(
      baseCount,
      Math.max(0, Number(options.afterPage ?? baseCount))
    );
    const insertIndices = parsePageRangesToZeroBased(
      String(options.insertRanges ?? "all"),
      insertDoc.getPageCount(),
      { deduplicate: true }
    );

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 65,
      message: `Inserting ${insertIndices.length} page(s) after page ${afterPage}...`,
    });

    const outDoc = await PDFDocument.create();
    const before = baseDoc.getPageIndices().slice(0, afterPage);
    const after = baseDoc.getPageIndices().slice(afterPage);

    if (before.length > 0) {
      (await outDoc.copyPages(baseDoc, before)).forEach((p) =>
        outDoc.addPage(p)
      );
    }
    (await outDoc.copyPages(insertDoc, insertIndices)).forEach((p) =>
      outDoc.addPage(p)
    );
    if (after.length > 0) {
      (await outDoc.copyPages(baseDoc, after)).forEach((p) =>
        outDoc.addPage(p)
      );
    }

    const outBytes = await outDoc.save({ useObjectStreams: true });
    const finalCount = outDoc.getPageCount();

    return {
      files: [
        {
          name: withExtension(files[0].name, "-inserted.pdf"),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: finalCount,
        },
      ],
      summary: `Inserted ${insertIndices.length} page(s) into ${files[0].name} (${finalCount} total pages).`,
      stats: {
        originalBytes: files[0].size + files[1].size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: finalCount,
      },
    };
  },
};

export interface ReplacePagesOptions {
  targetPages?: string; // e.g. "2" or "2-3"
  replacementRanges?: string;
}

export const replacePagesEngine: DocumentEngine<ReplacePagesOptions> = {
  id: "replace-pages",
  async validateInput(files) {
    await validateSingleOrMultiPdf(files);
    if (files.length < 2) {
      throw new Error(
        "Select the target PDF first and the replacement PDF second."
      );
    }
  },
  async process(files, options, ctx) {
    const started = performance.now();
    const targetBytes = await readFileAsUint8Array(files[0]);
    const replacementBytes = await readFileAsUint8Array(files[1]);
    const targetDoc = await loadPdfDocument(targetBytes, files[0].name);
    const replacementDoc = await loadPdfDocument(
      replacementBytes,
      files[1].name
    );

    const targetCount = targetDoc.getPageCount();
    const targetIndices = parsePageRangesToZeroBased(
      String(options.targetPages ?? "1"),
      targetCount,
      { deduplicate: true }
    );
    const replacementIndices = parsePageRangesToZeroBased(
      String(options.replacementRanges ?? "all"),
      replacementDoc.getPageCount(),
      { deduplicate: true }
    );

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 65,
      message: `Replacing ${targetIndices.length} target page(s)...`,
    });

    const outDoc = await PDFDocument.create();
    const targetSet = new Set(targetIndices);
    let insertedReplacement = false;

    for (let i = 0; i < targetCount; i++) {
      if (targetSet.has(i)) {
        if (!insertedReplacement) {
          const copied = await outDoc.copyPages(
            replacementDoc,
            replacementIndices
          );
          copied.forEach((p) => outDoc.addPage(p));
          insertedReplacement = true;
        }
      } else {
        const [copied] = await outDoc.copyPages(targetDoc, [i]);
        outDoc.addPage(copied);
      }
    }

    const outBytes = await outDoc.save({ useObjectStreams: true });
    const finalCount = outDoc.getPageCount();

    return {
      files: [
        {
          name: withExtension(files[0].name, "-replaced.pdf"),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: finalCount,
        },
      ],
      summary: `Replaced page(s) ${targetIndices.map((i) => i + 1).join(", ")} with ${replacementIndices.length} page(s).`,
      stats: {
        originalBytes: files[0].size + files[1].size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: finalCount,
      },
    };
  },
};

export interface AddBlankPagesOptions {
  position?: "start" | "end" | "after-page";
  afterPage?: number;
  count?: number;
  paperSize?: PaperSizeKey;
}

export const addBlankPagesEngine: DocumentEngine<AddBlankPagesOptions> = {
  id: "add-blank-pages",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    const doc = await loadPdfDocument(bytes, file.name);
    const total = doc.getPageCount();
    const count = Math.min(50, Math.max(1, Number(options.count ?? 1)));
    const position = options.position ?? "end";

    const refPage = doc.getPage(0);
    const refSize = refPage.getSize();
    const paper = options.paperSize ?? "Fit";
    const dims: [number, number] =
      paper === "Fit"
        ? [refSize.width, refSize.height]
        : PAPER_DIMENSIONS_PT[paper];

    let insertAt = total;
    if (position === "start") insertAt = 0;
    else if (position === "after-page") {
      insertAt = Math.min(total, Math.max(0, Number(options.afterPage ?? 1)));
    }

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 60,
      message: `Adding ${count} blank page(s)...`,
    });

    for (let i = 0; i < count; i++) {
      doc.insertPage(insertAt + i, dims);
    }

    const outBytes = await doc.save({ useObjectStreams: true });
    const finalCount = doc.getPageCount();

    return {
      files: [
        {
          name: withExtension(file.name, "-with-blank-pages.pdf"),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: finalCount,
        },
      ],
      summary: `Inserted ${count} blank page(s); total ${finalCount} pages.`,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: finalCount,
      },
    };
  },
};
