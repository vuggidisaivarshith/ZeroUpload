import type { EngineOutputFile } from "@/types/engine";
import { sanitizeFilename } from "./file-validation";

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / Math.pow(1024, idx);
  return `${value >= 100 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function toBlobFromBytes(
  bytes: Uint8Array,
  mimeType: string
): Blob {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy], { type: mimeType });
}

export function triggerSingleFileDownload(file: EngineOutputFile): void {
  const blob = toBlobFromBytes(file.bytes, file.mimeType);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = sanitizeFilename(file.name, "output");
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function packageFilesAsZip(
  files: EngineOutputFile[],
  zipFilename = "converted-files.zip"
): Promise<EngineOutputFile> {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const usedNames = new Set<string>();

  for (const file of files) {
    let candidate = sanitizeFilename(file.name, "file");
    if (usedNames.has(candidate)) {
      const dot = candidate.lastIndexOf(".");
      const stem = dot > 0 ? candidate.slice(0, dot) : candidate;
      const ext = dot > 0 ? candidate.slice(dot) : "";
      let counter = 2;
      while (usedNames.has(`${stem}-${counter}${ext}`)) {
        counter++;
      }
      candidate = `${stem}-${counter}${ext}`;
    }
    usedNames.add(candidate);
    zip.file(candidate, file.bytes);
  }

  const zipBytes = await zip.generateAsync({
    type: "uint8array",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  return {
    name: sanitizeFilename(zipFilename, "converted-files.zip"),
    mimeType: "application/zip",
    bytes: zipBytes,
  };
}
