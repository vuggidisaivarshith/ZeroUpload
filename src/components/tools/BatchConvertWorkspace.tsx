"use client";

import { useRef, useState } from "react";
import {
  Archive,
  CheckCircle2,
  Download,
  Loader2,
  Play,
  RefreshCw,
  Trash2,
  XCircle,
} from "lucide-react";
import type { ToolDefinition } from "@/types/tool";
import type { BatchItemState, EngineOutputFile } from "@/types/engine";
import { runEnginePipeline } from "@/engines/registry";
import { ensureEnginesRegistered } from "@/engines/bootstrap";
import { formatBytes, packageFilesAsZip, triggerSingleFileDownload } from "@/lib/format";
import { FileDropzone } from "@/components/upload/FileDropzone";

type BatchOperation =
  | "compress-pdf"
  | "remove-metadata"
  | "pdf-to-jpg"
  | "jpg-to-pdf";

export function BatchConvertWorkspace({ tool }: { tool: ToolDefinition }) {
  const [items, setItems] = useState<BatchItemState[]>([]);
  const [operation, setOperation] = useState<BatchOperation>("compress-pdf");
  const [isRunning, setIsRunning] = useState(false);
  const [zipping, setZipping] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const handleFilesAccepted = (accepted: File[]) => {
    const newItems: BatchItemState[] = accepted.map((file, idx) => ({
      id: `${file.name}-${file.size}-${Date.now()}-${idx}`,
      file,
      stage: "FILE_SELECTED",
      percent: 0,
      message: "Queued",
    }));
    setItems((prev) => [...prev, ...newItems].slice(0, 30));
  };

  const runItem = async (
    item: BatchItemState,
    signal: AbortSignal
  ): Promise<BatchItemState> => {
    try {
      const ext = item.file.name.split(".").pop()?.toLowerCase() ?? "";
      const targetEngine =
        operation === "jpg-to-pdf" && ext === "png" ? "png-to-pdf" : operation;
      const res = await runEnginePipeline(
        targetEngine,
        [item.file],
        targetEngine === "compress-pdf" ? { level: "recommended" } : {},
        (p) => {
          setItems((prev) =>
            prev.map((it) =>
              it.id === item.id
                ? { ...it, stage: p.stage, percent: p.percent, message: p.message }
                : it
            )
          );
        },
        signal
      );
      return {
        ...item,
        stage: "READY_TO_DOWNLOAD",
        percent: 100,
        message: res.summary || "Completed",
        result: res,
        error: undefined,
      };
    } catch (err) {
      return {
        ...item,
        stage: "ERROR",
        percent: 0,
        message: "Failed",
        error: err instanceof Error ? err.message : "Processing failed.",
      };
    }
  };

  const handleStartBatch = async (onlyFailed = false) => {
    ensureEnginesRegistered();
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsRunning(true);

    const targets = items.filter((it) =>
      onlyFailed
        ? it.stage === "ERROR"
        : it.stage !== "READY_TO_DOWNLOAD"
    );

    for (const item of targets) {
      if (controller.signal.aborted) break;
      const updated = await runItem(item, controller.signal);
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? updated : it))
      );
    }

    setIsRunning(false);
  };

  const completedOutputs: EngineOutputFile[] = items.flatMap(
    (it) => it.result?.files ?? []
  );
  const failedCount = items.filter((it) => it.stage === "ERROR").length;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 space-y-5">
      <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Batch Operation
          </label>
          <select
            disabled={isRunning}
            value={operation}
            onChange={(e) => setOperation(e.target.value as BatchOperation)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="compress-pdf">Compress PDF (Each PDF)</option>
            <option value="remove-metadata">Remove Metadata (Each PDF)</option>
            <option value="pdf-to-jpg">PDF to JPG (Each PDF)</option>
            <option value="jpg-to-pdf">JPG/PNG to Individual PDF</option>
          </select>
        </div>
        <div className="flex items-end text-xs text-slate-600">
          Browser memory safety limit: up to 30 files queued sequentially with automatic ZIP bundling.
        </div>
      </div>

      <FileDropzone
        accept={tool.acceptAttribute}
        allowedExtensions={tool.inputFormats}
        maxFileSizeMB={tool.maxFileSizeMB}
        allowMultiple={true}
        maxFiles={30}
        currentCount={items.length}
        disabled={isRunning}
        onFilesAccepted={handleFilesAccepted}
      />

      {items.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={isRunning}
                onClick={() => void handleStartBatch(false)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:bg-slate-300"
              >
                <Play className="h-4 w-4" />
                {isRunning ? "Running Batch..." : "Start Batch"}
              </button>

              {isRunning && (
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
              )}

              {failedCount > 0 && !isRunning && (
                <button
                  type="button"
                  onClick={() => void handleStartBatch(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900"
                >
                  <RefreshCw className="h-4 w-4" /> Retry Failed ({failedCount})
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {completedOutputs.length > 0 && (
                <button
                  type="button"
                  disabled={zipping}
                  onClick={async () => {
                    setZipping(true);
                    try {
                      const zip = await packageFilesAsZip(
                        completedOutputs,
                        `batch-${operation}.zip`
                      );
                      triggerSingleFileDownload(zip);
                    } finally {
                      setZipping(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
                >
                  <Archive className="h-4 w-4" />
                  {zipping
                    ? "Zipping..."
                    : `Download All ZIP (${completedOutputs.length})`}
                </button>
              )}
              <button
                type="button"
                disabled={isRunning}
                onClick={() =>
                  setItems((prev) =>
                    prev.filter((it) => it.stage !== "READY_TO_DOWNLOAD")
                  )
                }
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear Completed
              </button>
            </div>
          </div>

          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">
            {items.map((it) => (
              <li
                key={it.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">
                    {it.file.name}{" "}
                    <span className="font-normal text-xs text-slate-500">
                      ({formatBytes(it.file.size)})
                    </span>
                  </p>
                  <p className="text-xs text-slate-600">
                    {it.error ? (
                      <span className="text-red-700">{it.error}</span>
                    ) : (
                      it.message
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {it.stage === "READY_TO_DOWNLOAD" ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      {it.result?.files[0] && (
                        <button
                          type="button"
                          onClick={() =>
                            triggerSingleFileDownload(it.result!.files[0])
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700"
                        >
                          <Download className="h-3.5 w-3.5" /> Download
                        </button>
                      )}
                    </>
                  ) : it.stage === "ERROR" ? (
                    <XCircle className="h-4 w-4 text-red-600" />
                  ) : it.stage === "PROCESSING" || it.stage === "LOADING_ENGINE" ? (
                    <Loader2 className="h-4 w-4 animate-spin text-red-600" />
                  ) : (
                    <span className="text-xs text-slate-400">Pending</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
