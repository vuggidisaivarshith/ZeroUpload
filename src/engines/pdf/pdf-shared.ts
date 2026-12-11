import { PDFDocument } from "@cantoo/pdf-lib";
import { sanitizeFilename } from "@/lib/file-validation";

export type PaperSizeKey = "A4" | "A3" | "A5" | "Letter" | "Fit";
export type PageOrientation = "portrait" | "landscape" | "auto";

export const PAPER_DIMENSIONS_PT: Record<
  Exclude<PaperSizeKey, "Fit">,
  [number, number]
> = {
  A4: [595.28, 841.89],
  A3: [841.89, 1190.55],
  A5: [419.53, 595.28],
  Letter: [612, 792],
};

export async function readFileAsUint8Array(file: File): Promise<Uint8Array> {
  const buf = await file.arrayBuffer();
  return new Uint8Array(buf);
}

/**
 * Loads a PDF safely with clear user-facing errors for password-protected or corrupted files.
 */
export async function loadPdfDocument(
  bytes: Uint8Array,
  filename: string,
  options: { password?: string; ignoreEncryption?: boolean } = {}
): Promise<PDFDocument> {
  try {
    const doc = await PDFDocument.load(bytes, {
      password: options.password,
      ignoreEncryption: options.ignoreEncryption ?? false,
      updateMetadata: false,
    });
    if (doc.isEncrypted && !options.password && !options.ignoreEncryption) {
      throw new Error(
        `"${sanitizeFilename(filename)}" is password-protected. Unlock it first using Unlock PDF.`
      );
    }
    return doc;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (
      msg.toLowerCase().includes("password") ||
      msg.toLowerCase().includes("encrypted")
    ) {
      throw new Error(
        `"${sanitizeFilename(filename)}" is encrypted or password-protected. Use Unlock PDF with the authorized password first.`
      );
    }
    throw new Error(
      `Failed to read "${sanitizeFilename(filename)}" as a valid PDF (${msg}). Try Repair PDF if the file is damaged.`
    );
  }
}

export async function validateSingleOrMultiPdf(files: File[]): Promise<void> {
  if (!files || files.length === 0) {
    throw new Error("Please select at least one PDF file.");
  }
  for (const file of files) {
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext !== "pdf") {
      throw new Error(
        `"${sanitizeFilename(file.name)}" is not a PDF file (.pdf required).`
      );
    }
  }
}
