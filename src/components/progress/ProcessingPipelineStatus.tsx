"use client";

import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import type { ProcessingProgress, ProcessingStage } from "@/types/engine";

const ORDERED_STAGES: Array<{ key: ProcessingStage; label: string }> = [
  { key: "FILE_SELECTED", label: "File selected" },
  { key: "FILE_VALIDATED", label: "Validated" },
  { key: "LOADING_ENGINE", label: "Engine loaded" },
  { key: "PROCESSING", label: "Processing" },
  { key: "VALIDATING_OUTPUT", label: "Output checked" },
  { key: "READY_TO_DOWNLOAD", label: "Ready" },
];

export function ProcessingPipelineStatus({
  progress,
  isRunning,
  onCancel,
}: {
  progress: ProcessingProgress;
  isRunning: boolean;
  onCancel?: () => void;
}) {
  if (progress.stage === "IDLE") return null;

  const activeIdx = ORDERED_STAGES.findIndex((s) => s.key === progress.stage);

  return (
    <div
      role="status"
      aria-live="polite"
      className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          {progress.stage === "ERROR" ? (
            <XCircle className="h-5 w-5 text-red-600" aria-hidden="true" />
          ) : progress.stage === "READY_TO_DOWNLOAD" ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          ) : (
            <Loader2 className="h-5 w-5 animate-spin text-red-600" aria-hidden="true" />
          )}
          <span>{progress.message}</span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold tabular-nums text-slate-600">
            {Math.round(progress.percent)}%
          </span>
          {isRunning && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className={`h-full transition-all duration-200 ${
            progress.stage === "ERROR"
              ? "bg-red-600"
              : progress.stage === "READY_TO_DOWNLOAD"
                ? "bg-emerald-600"
                : "bg-red-600"
          }`}
          style={{ width: `${Math.min(100, Math.max(0, progress.percent))}%` }}
        />
      </div>

      <ol className="mt-3 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        {ORDERED_STAGES.map((step, idx) => {
          const isComplete =
            progress.stage === "READY_TO_DOWNLOAD" ||
            (activeIdx >= 0 && idx < activeIdx);
          const isCurrent = activeIdx === idx && progress.stage !== "READY_TO_DOWNLOAD";
          return (
            <li
              key={step.key}
              className={`rounded-md px-2 py-1 text-center text-[11px] font-medium ${
                isComplete
                  ? "bg-emerald-100 text-emerald-900"
                  : isCurrent
                    ? "bg-red-100 text-red-900"
                    : "bg-white text-slate-400 border border-slate-200"
              }`}
            >
              {step.label}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
