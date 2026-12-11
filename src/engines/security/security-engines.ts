import { PDFDocument, PDFDict, PDFName } from "@cantoo/pdf-lib";
import type { DocumentEngine } from "@/types/engine";
import { sanitizeFilename, withExtension } from "@/lib/file-validation";
import {
  loadPdfDocument,
  readFileAsUint8Array,
  validateSingleOrMultiPdf,
} from "../pdf/pdf-shared";

export interface ProtectPdfOptions {
  userPassword?: string;
  ownerPassword?: string;
  algorithm?: "AES-256" | "AES-128";
  allowPrinting?: boolean;
  allowCopying?: boolean;
  allowModifying?: boolean;
  allowAnnotating?: boolean;
}

export const protectPdfEngine: DocumentEngine<ProtectPdfOptions> = {
  id: "protect-pdf",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const userPassword = String(options.userPassword ?? "");
    const ownerPassword = String(options.ownerPassword ?? "") || userPassword;

    if (!userPassword && !ownerPassword) {
      throw new Error("Enter a document password to encrypt this PDF.");
    }

    const bytes = await readFileAsUint8Array(file);
    const doc = await loadPdfDocument(bytes, file.name);
    const pageCount = doc.getPageCount();
    const algorithm = options.algorithm ?? "AES-256";

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 60,
      message: `Encrypting PDF locally with ${algorithm}...`,
    });

    doc.encrypt({
      userPassword: userPassword || undefined,
      ownerPassword: ownerPassword || undefined,
      algorithm,
      permissions: {
        printing: options.allowPrinting ? "highResolution" : false,
        copying: Boolean(options.allowCopying),
        modifying: Boolean(options.allowModifying),
        annotating: Boolean(options.allowAnnotating),
        fillingForms: Boolean(options.allowModifying),
        contentAccessibility: true,
        documentAssembly: Boolean(options.allowModifying),
      },
    });

    const outBytes = await doc.save({ useObjectStreams: false });

    return {
      files: [
        {
          name: withExtension(file.name, "-protected.pdf"),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount,
        },
      ],
      summary: `Encrypted "${sanitizeFilename(file.name)}" with ${algorithm} local encryption.`,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: pageCount,
      },
    };
  },
};

export interface UnlockPdfOptions {
  password?: string;
}

export const unlockPdfEngine: DocumentEngine<UnlockPdfOptions> = {
  id: "unlock-pdf",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const password = String(options.password ?? "");
    const bytes = await readFileAsUint8Array(file);

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 45,
      message: "Decrypting PDF locally with provided password...",
    });

    let loaded: PDFDocument;
    try {
      loaded = await PDFDocument.load(bytes, {
        password: password || undefined,
        ignoreEncryption: false,
        updateMetadata: false,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(
        `Unable to unlock "${sanitizeFilename(file.name)}". Verify that you entered the exact authorized password (${msg}).`
      );
    }

    if (loaded.isEncrypted && !password) {
      throw new Error(
        "This PDF is encrypted. Enter the authorized user or owner password."
      );
    }

    // Re-build into an unencrypted PDFDocument
    const unlockedDoc = await PDFDocument.create();
    const copied = await unlockedDoc.copyPages(loaded, loaded.getPageIndices());
    copied.forEach((p) => unlockedDoc.addPage(p));
    const outBytes = await unlockedDoc.save({ useObjectStreams: true });

    return {
      files: [
        {
          name: withExtension(file.name, "-unlocked.pdf"),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: unlockedDoc.getPageCount(),
        },
      ],
      summary: `Decrypted "${sanitizeFilename(file.name)}" (${unlockedDoc.getPageCount()} pages).`,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: unlockedDoc.getPageCount(),
      },
    };
  },
};

export const removeMetadataEngine: DocumentEngine<Record<string, unknown>> = {
  id: "remove-metadata",
  validateInput: validateSingleOrMultiPdf,
  async process(files, _options, ctx) {
    const started = performance.now();
    const outFiles = [];
    let totalOrig = 0;
    let totalProc = 0;
    let totalPages = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      totalOrig += file.size;
      ctx.onProgress({
        stage: "PROCESSING",
        percent: 30 + Math.round(((i + 1) / files.length) * 60),
        message: `Stripping metadata from "${file.name}"...`,
      });

      const bytes = await readFileAsUint8Array(file);
      const src = await loadPdfDocument(bytes, file.name);
      const clean = await PDFDocument.create();
      const copied = await clean.copyPages(src, src.getPageIndices());
      copied.forEach((p) => clean.addPage(p));

      clean.setTitle("");
      clean.setAuthor("");
      clean.setSubject("");
      clean.setKeywords([]);
      clean.setProducer("");
      clean.setCreator("");
      try {
        clean.catalog.delete(PDFName.of("Metadata"));
      } catch {
        // ignore
      }

      const outBytes = await clean.save({ useObjectStreams: true });
      totalProc += outBytes.byteLength;
      totalPages += clean.getPageCount();
      outFiles.push({
        name: withExtension(file.name, "-clean-metadata.pdf"),
        mimeType: "application/pdf",
        bytes: outBytes,
        pageCount: clean.getPageCount(),
      });
    }

    return {
      files: outFiles,
      summary: `Removed Info dictionary & XMP metadata from ${files.length} PDF(s).`,
      stats: {
        originalBytes: totalOrig,
        processedBytes: totalProc,
        durationMs: performance.now() - started,
        pagesProcessed: totalPages,
      },
    };
  },
};

export const securityInspectorEngine: DocumentEngine<{ password?: string }> = {
  id: "security-inspector",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    const headerLine =
      new TextDecoder("latin1")
        .decode(bytes.subarray(0, 64))
        .match(/%PDF-\d\.\d/)?.[0] ?? "Unknown";

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 55,
      message: "Inspecting encryption headers and document properties...",
    });

    let isEncrypted = false;
    let unlocked = false;
    let pageCount = 0;
    let encryptDetails: Record<string, unknown> = {};
    let docTitle = "";
    let docProducer = "";

    try {
      const doc = await PDFDocument.load(bytes, {
        password: options.password || undefined,
        ignoreEncryption: true,
        updateMetadata: false,
      });
      isEncrypted = doc.isEncrypted;
      pageCount = doc.getPageCount();
      docTitle = doc.getTitle() || "";
      docProducer = doc.getProducer() || "";

      const encryptRef = doc.context.trailerInfo.Encrypt;
      if (encryptRef) {
        const lookedUp = doc.context.lookup(encryptRef);
        if (lookedUp instanceof PDFDict) {
          encryptDetails = {
            filter: lookedUp.get(PDFName.of("Filter"))?.toString() ?? null,
            versionV: lookedUp.get(PDFName.of("V"))?.toString() ?? null,
            revisionR: lookedUp.get(PDFName.of("R"))?.toString() ?? null,
            keyLengthBits: lookedUp.get(PDFName.of("Length"))?.toString() ?? null,
          };
        }
      }

      if (isEncrypted && options.password) {
        try {
          await PDFDocument.load(bytes, {
            password: options.password,
            ignoreEncryption: false,
          });
          unlocked = true;
        } catch {
          unlocked = false;
        }
      }
    } catch (err) {
      throw new Error(
        `Could not inspect "${file.name}": ${err instanceof Error ? err.message : String(err)}`
      );
    }

    const report = {
      filename: sanitizeFilename(file.name),
      fileSizeBytes: file.size,
      pdfHeaderVersion: headerLine,
      isEncrypted,
      passwordVerified: isEncrypted ? unlocked : null,
      encryptionDictionary: encryptDetails,
      pageCount,
      metadataPreview: {
        title: docTitle || null,
        producer: docProducer || null,
      },
      inspectedLocallyAt: new Date().toISOString(),
    };

    const jsonText = JSON.stringify(report, null, 2);
    const jsonBytes = new TextEncoder().encode(jsonText);

    return {
      files: [
        {
          name: withExtension(file.name, "-security-audit.json"),
          mimeType: "application/json",
          bytes: jsonBytes,
        },
      ],
      summary: isEncrypted
        ? `PDF is ENCRYPTED (${headerLine}, ${pageCount} pages).`
        : `PDF is UNENCRYPTED (${headerLine}, ${pageCount} pages).`,
      extraTextOutput: jsonText,
      extraJsonOutput: report,
      stats: {
        originalBytes: file.size,
        processedBytes: jsonBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: pageCount,
      },
    };
  },
};

export const metadataViewerEngine: DocumentEngine<Record<string, unknown>> = {
  id: "metadata-viewer",
  validateInput: validateSingleOrMultiPdf,
  async process(files, _options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    const doc = await loadPdfDocument(bytes, file.name, {
      ignoreEncryption: true,
    });
    const pageCount = doc.getPageCount();

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 60,
      message: "Reading PDF metadata and page dimensions...",
    });

    const headerVersion =
      new TextDecoder("latin1")
        .decode(bytes.subarray(0, 64))
        .match(/%PDF-\d\.\d/)?.[0] ?? "Unknown";

    const pages = doc.getPages().map((p, idx) => {
      const { width, height } = p.getSize();
      return {
        page: idx + 1,
        widthPt: Number(width.toFixed(2)),
        heightPt: Number(height.toFixed(2)),
        widthMm: Number(((width * 25.4) / 72).toFixed(1)),
        heightMm: Number(((height * 25.4) / 72).toFixed(1)),
        rotationDeg: p.getRotation().angle,
      };
    });

    const info = {
      filename: sanitizeFilename(file.name),
      sizeBytes: file.size,
      pdfVersion: headerVersion,
      isEncrypted: doc.isEncrypted,
      pageCount,
      metadata: {
        title: doc.getTitle() ?? null,
        author: doc.getAuthor() ?? null,
        subject: doc.getSubject() ?? null,
        keywords: doc.getKeywords() ?? null,
        creator: doc.getCreator() ?? null,
        producer: doc.getProducer() ?? null,
        creationDate: doc.getCreationDate()?.toISOString() ?? null,
        modificationDate: doc.getModificationDate()?.toISOString() ?? null,
      },
      pages,
    };

    const jsonText = JSON.stringify(info, null, 2);
    const jsonBytes = new TextEncoder().encode(jsonText);

    return {
      files: [
        {
          name: withExtension(file.name, "-metadata.json"),
          mimeType: "application/json",
          bytes: jsonBytes,
        },
      ],
      summary: `Inspected ${pageCount} page(s) • ${headerVersion} • ${doc.isEncrypted ? "Encrypted" : "Unencrypted"}.`,
      extraTextOutput: jsonText,
      extraJsonOutput: info,
      stats: {
        originalBytes: file.size,
        processedBytes: jsonBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: pageCount,
      },
    };
  },
};
