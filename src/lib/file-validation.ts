export const FILE_LIMITS = {
  MAX_SINGLE_FILE_MB: 250,
  WARN_LARGE_FILE_MB: 80,
  MAX_BATCH_FILES: 30,
  MAX_BATCH_TOTAL_MB: 500,
  MAX_ZIP_ENTRIES: 2000,
  MAX_ZIP_UNCOMPRESSED_BYTES: 512 * 1024 * 1024, // 512 MB decompression-bomb cap
} as const;

export type DetectedFileSignature =
  | "pdf"
  | "png"
  | "jpeg"
  | "gif"
  | "webp"
  | "tiff"
  | "zip-ooxml"
  | "rtf"
  | "svg"
  | "html"
  | "text"
  | "unknown";

/**
 * Sanitizes an untrusted filename to prevent path traversal, control characters,
 * or OS-reserved symbols when generating downloads or displaying names.
 */
export function sanitizeFilename(rawName: string, fallback = "document"): string {
  const base = rawName.split(/[\\/]/).pop() ?? fallback;
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g, "_")
    .replace(/^\.+/, "")
    .trim();
  return cleaned.length > 0 ? cleaned.slice(0, 180) : fallback;
}

/**
 * Replaces or appends the desired file extension cleanly.
 */
export function withExtension(filename: string, ext: string): string {
  const safe = sanitizeFilename(filename);
  const cleanExt = ext.startsWith(".") ? ext : `.${ext}`;
  const dotIdx = safe.lastIndexOf(".");
  const stem = dotIdx > 0 ? safe.slice(0, dotIdx) : safe;
  return `${stem}${cleanExt}`;
}

/**
 * Inspects the leading magic bytes of a file/Uint8Array to verify its true binary format.
 */
export function detectSignatureFromBytes(bytes: Uint8Array): DetectedFileSignature {
  if (bytes.length >= 5) {
    // %PDF-
    if (
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d
    ) {
      return "pdf";
    }
    // {\rtf
    if (
      bytes[0] === 0x7b &&
      bytes[1] === 0x5c &&
      bytes[2] === 0x72 &&
      bytes[3] === 0x74 &&
      bytes[4] === 0x66
    ) {
      return "rtf";
    }
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png";
  }

  // JPEG: FF D8 FF
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "jpeg";
  }

  // GIF87a / GIF89a
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46
  ) {
    return "gif";
  }

  // WEBP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "webp";
  }

  // TIFF: II*\0 or MM\0*
  if (
    bytes.length >= 4 &&
    ((bytes[0] === 0x49 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x2a &&
      bytes[3] === 0x00) ||
      (bytes[0] === 0x4d &&
        bytes[1] === 0x4d &&
        bytes[2] === 0x00 &&
        bytes[3] === 0x2a))
  ) {
    return "tiff";
  }

  // ZIP / OOXML (DOCX, XLSX, PPTX, EPUB): PK\x03\x04 or PK\x05\x06
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) ||
      (bytes[2] === 0x05 && bytes[3] === 0x06))
  ) {
    return "zip-ooxml";
  }

  // Text-based XML/SVG/HTML checks on first 512 bytes
  const head = new TextDecoder("utf-8", { fatal: false })
    .decode(bytes.subarray(0, Math.min(bytes.length, 512)))
    .trimStart()
    .toLowerCase();

  if (head.includes("<svg")) return "svg";
  if (head.startsWith("<!doctype html") || head.startsWith("<html")) {
    return "html";
  }

  // Check if mostly printable UTF-8 text (no excessive null bytes)
  let nullCount = 0;
  const checkLen = Math.min(bytes.length, 512);
  for (let i = 0; i < checkLen; i++) {
    if (bytes[i] === 0) nullCount++;
  }
  if (checkLen > 0 && nullCount === 0) {
    return "text";
  }

  return "unknown";
}

export async function readFileHeaderBytes(
  file: File,
  length = 1024
): Promise<Uint8Array> {
  const slice = file.slice(0, Math.min(file.size, length));
  const buffer = await slice.arrayBuffer();
  return new Uint8Array(buffer);
}

const EXTENSION_TO_EXPECTED_SIGNATURES: Record<
  string,
  DetectedFileSignature[]
> = {
  pdf: ["pdf"],
  png: ["png"],
  jpg: ["jpeg"],
  jpeg: ["jpeg"],
  webp: ["webp"],
  gif: ["gif"],
  tif: ["tiff"],
  tiff: ["tiff"],
  svg: ["svg", "text"],
  docx: ["zip-ooxml"],
  xlsx: ["zip-ooxml"],
  pptx: ["zip-ooxml"],
  epub: ["zip-ooxml"],
  rtf: ["rtf", "text"],
  html: ["html", "text"],
  htm: ["html", "text"],
  txt: ["text", "html", "svg", "rtf"],
  csv: ["text"],
  md: ["text"],
};

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  warning?: string;
  signature: DetectedFileSignature;
}

export async function validateUploadedFile(
  file: File,
  allowedExtensions: string[],
  maxSizeMB: number = FILE_LIMITS.MAX_SINGLE_FILE_MB
): Promise<FileValidationResult> {
  if (!file || file.size === 0) {
    return {
      valid: false,
      error: `"${sanitizeFilename(file?.name || "file")}" is empty (0 bytes).`,
      signature: "unknown",
    };
  }

  const maxBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `"${sanitizeFilename(file.name)}" exceeds the ${maxSizeMB} MB browser limit.`,
      signature: "unknown",
    };
  }

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const normalizedAllowed = allowedExtensions.map((e) =>
    e.replace(/^\./, "").toLowerCase()
  );
  if (normalizedAllowed.length > 0 && !normalizedAllowed.includes(ext)) {
    return {
      valid: false,
      error: `Unsupported file type ".${ext || "unknown"}". Expected: ${normalizedAllowed
        .map((e) => `.${e}`)
        .join(", ")}.`,
      signature: "unknown",
    };
  }

  const headerBytes = await readFileHeaderBytes(file, 1024);
  const signature = detectSignatureFromBytes(headerBytes);

  // Some PDFs have leading whitespace/junk bytes before %PDF- (within first 1KB)
  if (ext === "pdf" && signature !== "pdf") {
    const headerStr = new TextDecoder("latin1").decode(headerBytes);
    if (headerStr.includes("%PDF-")) {
      return {
        valid: true,
        signature: "pdf",
        warning:
          file.size > FILE_LIMITS.WARN_LARGE_FILE_MB * 1024 * 1024
            ? "Large file detected. Processing may take extra memory on mobile devices."
            : undefined,
      };
    }
    return {
      valid: false,
      error: `"${sanitizeFilename(file.name)}" does not have a valid PDF file header (%PDF-). The file may be corrupted or renamed.`,
      signature,
    };
  }

  const expected = EXTENSION_TO_EXPECTED_SIGNATURES[ext];
  if (expected && signature !== "unknown" && !expected.includes(signature)) {
    return {
      valid: false,
      error: `"${sanitizeFilename(file.name)}" content (${signature}) does not match its ".${ext}" extension.`,
      signature,
    };
  }

  const warning =
    file.size > FILE_LIMITS.WARN_LARGE_FILE_MB * 1024 * 1024
      ? `Large file (${(file.size / (1024 * 1024)).toFixed(1)} MB): processing stays local in your browser and may use significant RAM.`
      : undefined;

  return { valid: true, signature, warning };
}

/**
 * Guards against ZIP / OOXML decompression bombs before extracting entries.
 */
export function assertSafeZipMetrics(
  entryCount: number,
  totalUncompressedBytes: number
): void {
  if (entryCount > FILE_LIMITS.MAX_ZIP_ENTRIES) {
    throw new Error(
      `Archive contains too many entries (${entryCount}). Maximum allowed is ${FILE_LIMITS.MAX_ZIP_ENTRIES}.`
    );
  }
  if (totalUncompressedBytes > FILE_LIMITS.MAX_ZIP_UNCOMPRESSED_BYTES) {
    throw new Error(
      `Archive uncompressed size exceeds the ${Math.round(
        FILE_LIMITS.MAX_ZIP_UNCOMPRESSED_BYTES / (1024 * 1024)
      )} MB safety limit.`
    );
  }
}
