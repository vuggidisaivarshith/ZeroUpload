"use client";

import { useRef, useState } from "react";
import { AlertCircle, FileUp, ShieldCheck } from "lucide-react";
import { validateUploadedFile, sanitizeFilename } from "@/lib/file-validation";
import { siteConfig } from "@/config/site";

export interface FileDropzoneProps {
  accept: string;
  allowedExtensions: string[];
  maxFileSizeMB: number;
  allowMultiple: boolean;
  maxFiles?: number;
  currentCount?: number;
  disabled?: boolean;
  onFilesAccepted: (files: File[], warnings: string[]) => void;
  label?: string;
}

export function FileDropzone({
  accept,
  allowedExtensions,
  maxFileSizeMB,
  allowMultiple,
  maxFiles = 30,
  currentCount = 0,
  disabled = false,
  onFilesAccepted,
  label,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [validating, setValidating] = useState(false);

  async function handleFileList(list: FileList | null) {
    if (!list || list.length === 0 || disabled) return;
    setValidating(true);
    setErrors([]);

    const incoming = Array.from(list);
    const nextErrors: string[] = [];
    const nextWarnings: string[] = [];
    const accepted: File[] = [];

    const remainingSlots = allowMultiple
      ? Math.max(0, maxFiles - currentCount)
      : 1;

    const toProcess = allowMultiple
      ? incoming.slice(0, remainingSlots)
      : [incoming[0]];

    if (allowMultiple && incoming.length > remainingSlots) {
      nextErrors.push(
        `Only ${remainingSlots} more file(s) allowed (maximum ${maxFiles} files per batch).`
      );
    }

    for (const file of toProcess) {
      const check = await validateUploadedFile(
        file,
        allowedExtensions,
        maxFileSizeMB
      );
      if (!check.valid) {
        nextErrors.push(
          check.error || `Invalid file: ${sanitizeFilename(file.name)}`
        );
      } else {
        accepted.push(file);
        if (check.warning) {
          nextWarnings.push(check.warning);
        }
      }
    }

    setErrors(nextErrors);
    setValidating(false);

    if (accepted.length > 0) {
      onFilesAccepted(accepted, nextWarnings);
    }
  }

  return (
    <div>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={label || "Select or drop files to process locally"}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void handleFileList(e.dataTransfer.files);
        }}
        className={`relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
          disabled
            ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-60"
            : isDragging
              ? "border-red-500 bg-red-50/70"
              : "border-slate-300 bg-slate-50/60 hover:border-red-400 hover:bg-red-50/30"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={allowMultiple}
          disabled={disabled}
          className="sr-only"
          onChange={(e) => {
            void handleFileList(e.target.files);
            e.target.value = "";
          }}
        />

        <div
          className={`mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-b from-red-600 to-red-700 text-white shadow-sm transition-transform duration-150 ease-out ${
            isDragging ? "scale-105" : ""
          }`}
        >
          <FileUp className="h-7 w-7" aria-hidden="true" />
        </div>

        <p className="text-base font-semibold text-slate-900">
          {validating
            ? "Inspecting file signatures..."
            : label ||
              (allowMultiple
                ? "Select files or drag & drop them here"
                : "Select a file or drag & drop it here")}
        </p>

        <p className="mt-1.5 text-xs text-slate-500">
          Supported:{" "}
          <span className="font-medium uppercase text-slate-700">
            {allowedExtensions.join(", ")}
          </span>{" "}
          • Max {maxFileSizeMB} MB per file
          {allowMultiple ? ` • Up to ${maxFiles} files` : ""}
        </p>

        <span className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-red-600 to-red-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:from-red-600 hover:to-red-800 active:scale-[0.98]">
          Choose {allowMultiple ? "Files" : "File"}
        </span>

        <p className="mt-4 flex items-center gap-1.5 text-xs font-medium text-emerald-800">
          <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          {siteConfig.privacyStatement}
        </p>
      </div>

      {errors.length > 0 && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
            <ul className="space-y-1">
              {errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
