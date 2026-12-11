"use client";

import { useState } from "react";
import { Archive, CheckCircle2, Copy, Download, FileCheck2 } from "lucide-react";
import type { EngineRunResult } from "@/types/engine";
import {
  formatBytes,
  formatDuration,
  packageFilesAsZip,
  triggerSingleFileDownload,
} from "@/lib/format";

export function OutputDownloadPanel({
  result,
  zipBaseName = "processed-documents",
}: {
  result: EngineRunResult;
  zipBaseName?: string;
}) {
  const [zipping, setZipping] = useState(false);
  const [copied, setCopied] = useState(false);

  const stats = result.stats;
  const hasMultipleFiles = result.files.length > 1;

  const handleDownloadAllZip = async () => {
    setZipping(true);
    try {
      const zipFile = await packageFilesAsZip(
        result.files,
        `${zipBaseName}.zip`
      );
      triggerSingleFileDownload(zipFile);
    } finally {
      setZipping(false);
    }
  };

  return (
    <div className="animate-result-reveal mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <span>Processing Complete — Ready to Download</span>
          </div>
          {result.summary && (
            <p className="mt-1 text-sm text-slate-700">{result.summary}</p>
          )}
        </div>

        {hasMultipleFiles && (
          <button
            type="button"
            disabled={zipping}
            onClick={handleDownloadAllZip}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-red-700 disabled:opacity-60"
          >
            <Archive className="h-4 w-4" aria-hidden="true" />
            {zipping
              ? "Packaging ZIP..."
              : `Download All (${result.files.length}) as ZIP`}
          </button>
        )}
      </div>

      {stats && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <div className="text-[11px] font-medium uppercase text-slate-500">
              Original Size
            </div>
            <div className="font-mono text-sm font-bold tabular-nums text-slate-900">
              {formatBytes(stats.originalBytes)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <div className="text-[11px] font-medium uppercase text-slate-500">
              Output Size
            </div>
            <div className="font-mono text-sm font-bold tabular-nums text-slate-900">
              {formatBytes(stats.processedBytes)}
            </div>
          </div>
          {typeof stats.reductionPercent === "number" && (
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
              <div className="text-[11px] font-medium uppercase text-slate-500">
                Size Change
              </div>
              <div
                className={`text-sm font-bold ${
                  stats.reductionPercent > 0
                    ? "text-emerald-700"
                    : "text-amber-700"
                }`}
              >
                {stats.reductionPercent > 0
                  ? `-${stats.reductionPercent.toFixed(1)}% smaller`
                  : stats.reductionPercent === 0
                    ? "0% (unchanged)"
                    : `+${Math.abs(stats.reductionPercent).toFixed(1)}% larger`}
              </div>
            </div>
          )}
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <div className="text-[11px] font-medium uppercase text-slate-500">
              Local Time
            </div>
            <div className="text-sm font-bold text-slate-900">
              {formatDuration(stats.durationMs)}
            </div>
          </div>
        </div>
      )}

      {result.warnings && result.warnings.length > 0 && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
          <ul className="list-disc pl-4 space-y-1">
            {result.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <ul className="mt-4 space-y-2">
        {result.files.map((file, idx) => (
          <li
            key={`${file.name}-${idx}`}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              <FileCheck2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {file.name}
                </p>
                <p className="text-xs text-slate-500">
                  {formatBytes(file.bytes.byteLength)}
                  {file.pageCount ? ` • ${file.pageCount} page(s)` : ""}
                  {file.width && file.height
                    ? ` • ${file.width}×${file.height}px`
                    : ""}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => triggerSingleFileDownload(file)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-b from-red-600 to-red-700 px-3.5 py-2 text-xs font-semibold text-white transition-all duration-150 hover:from-red-600 hover:to-red-800 active:scale-[0.98]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download
            </button>
          </li>
        ))}
      </ul>

      {result.extraTextOutput && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Extracted Output Preview
            </span>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(result.extraTextOutput || "");
                setCopied(true);
                window.setTimeout(() => setCopied(false), 2000);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              {copied ? "Copied!" : "Copy Text"}
            </button>
          </div>
          <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 font-mono text-xs text-slate-800">
            {result.extraTextOutput.slice(0, 15000)}
            {result.extraTextOutput.length > 15000
              ? "\n\n... [Preview truncated; download full output above]"
              : ""}
          </pre>
        </div>
      )}
    </div>
  );
}
