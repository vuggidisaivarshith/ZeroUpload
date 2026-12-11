"use client";

import { useRef, useState } from "react";
import { AlertTriangle, Info, Play, RotateCcw } from "lucide-react";
import type { ToolDefinition } from "@/types/tool";
import type { EngineRunResult, ProcessingProgress } from "@/types/engine";
import { runEnginePipeline } from "@/engines/registry";
import { ensureEnginesRegistered } from "@/engines/bootstrap";
import { FileDropzone } from "@/components/upload/FileDropzone";
import { FileQueueList } from "@/components/file-list/FileQueueList";
import { ProcessingPipelineStatus } from "@/components/progress/ProcessingPipelineStatus";
import { OutputDownloadPanel } from "@/components/download/OutputDownloadPanel";
import { CapabilityBadge } from "./CapabilityBadge";

export interface ToolWorkspaceProps {
  tool: ToolDefinition;
  renderOptions?: (args: {
    files: File[];
    options: Record<string, unknown>;
    setOptions: React.Dispatch<React.SetStateAction<Record<string, unknown>>>;
    disabled: boolean;
  }) => React.ReactNode;
  defaultOptions?: Record<string, unknown>;
  customWorkspace?: React.ReactNode;
}

const INITIAL_PROGRESS: ProcessingProgress = {
  stage: "IDLE",
  percent: 0,
  message: "",
};

export function ToolWorkspace({
  tool,
  renderOptions,
  defaultOptions = {},
  customWorkspace,
}: ToolWorkspaceProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [options, setOptions] = useState<Record<string, unknown>>(defaultOptions);
  const [progress, setProgress] = useState<ProcessingProgress>(INITIAL_PROGRESS);
  const [result, setResult] = useState<EngineRunResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  if (customWorkspace) {
    return <>{customWorkspace}</>;
  }

  const handleFilesAccepted = (accepted: File[], fileWarnings: string[]) => {
    setResult(null);
    setErrorMessage(null);
    setProgress(INITIAL_PROGRESS);
    setWarnings(fileWarnings);
    if (tool.allowMultiple) {
      setFiles((prev) => [...prev, ...accepted]);
    } else {
      setFiles([accepted[0]]);
    }
  };

  const handleRemove = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setResult(null);
    setErrorMessage(null);
  };

  const handleMove = (fromIndex: number, toIndex: number) => {
    setFiles((prev) => {
      const next = [...prev];
      const [item] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, item);
      return next;
    });
  };

  const handleReset = () => {
    abortRef.current?.abort();
    setFiles([]);
    setWarnings([]);
    setResult(null);
    setErrorMessage(null);
    setProgress(INITIAL_PROGRESS);
    setIsRunning(false);
  };

  const handleRun = async () => {
    if (tool.status === "not-yet-implemented") {
      setErrorMessage(
        `${tool.name} is scheduled in an upcoming phase and is intentionally disabled until its local engine is implemented and verified.`
      );
      return;
    }

    if (tool.minFiles && files.length < tool.minFiles) {
      setErrorMessage(
        `${tool.name} requires at least ${tool.minFiles} files.`
      );
      return;
    }

    ensureEnginesRegistered();
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsRunning(true);
    setErrorMessage(null);
    setResult(null);

    try {
      const runResult = await runEnginePipeline(
        tool.slug,
        files,
        options,
        (p) => setProgress(p),
        controller.signal
      );
      setResult(runResult);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setProgress({
          stage: "CANCELLED",
          percent: 0,
          message: "Processing cancelled.",
        });
      } else {
        const msg =
          err instanceof Error
            ? err.message
            : "An unexpected local processing error occurred.";
        setErrorMessage(msg);
        setProgress({
          stage: "ERROR",
          percent: 0,
          message: msg,
        });
      }
    } finally {
      setIsRunning(false);
    }
  };

  const canStart =
    files.length > 0 &&
    !isRunning &&
    tool.status !== "not-yet-implemented" &&
    (!tool.minFiles || files.length >= tool.minFiles);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <CapabilityBadge status={tool.status} />
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            {tool.offlineCompatible ? "Offline ready" : "Requires cached assets"}
          </span>
        </div>
        <span className="text-xs text-slate-500">
          Inputs: {tool.inputFormats.map((f) => f.toUpperCase()).join(", ")} → Output:{" "}
          {tool.outputFormats.map((f) => f.toUpperCase()).join(", ")}
        </span>
      </div>

      {tool.status === "not-yet-implemented" && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          <Info className="h-5 w-5 shrink-0 text-slate-500 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold text-slate-900">
              Engine Pending Implementation
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
              We never display fake conversions or placeholder downloads. This tool&apos;s local browser processing engine is scheduled for a subsequent build phase.
            </p>
          </div>
        </div>
      )}

      {tool.limitations && tool.limitations.length > 0 && (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-950">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" aria-hidden="true" />
            <ul className="space-y-1">
              {tool.limitations.map((lim, i) => (
                <li key={i}>{lim}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <FileDropzone
        accept={tool.acceptAttribute}
        allowedExtensions={tool.inputFormats}
        maxFileSizeMB={tool.maxFileSizeMB}
        allowMultiple={tool.allowMultiple}
        maxFiles={tool.maxFiles}
        currentCount={files.length}
        disabled={isRunning || tool.status === "not-yet-implemented"}
        onFilesAccepted={handleFilesAccepted}
      />

      {warnings.length > 0 && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          {warnings.map((w, i) => (
            <p key={i}>{w}</p>
          ))}
        </div>
      )}

      <FileQueueList
        files={files}
        allowReorder={tool.allowMultiple}
        disabled={isRunning}
        onRemove={handleRemove}
        onMove={handleMove}
        onClearAll={handleReset}
      />

      {files.length > 0 && renderOptions && (
        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            Processing Options
          </h2>
          {renderOptions({ files, options, setOptions, disabled: isRunning })}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
        >
          {errorMessage}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!canStart}
          onClick={handleRun}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-red-600 to-red-700 px-6 py-3 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:from-red-600 hover:to-red-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          {isRunning ? "Processing Locally..." : `Run ${tool.shortTitle}`}
        </button>

        {(files.length > 0 || result) && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>

      <ProcessingPipelineStatus
        progress={progress}
        isRunning={isRunning}
        onCancel={() => abortRef.current?.abort()}
      />

      {result && (
        <OutputDownloadPanel result={result} zipBaseName={tool.slug} />
      )}
    </div>
  );
}
