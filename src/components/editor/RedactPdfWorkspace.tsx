"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, EyeOff, RotateCcw, Undo2 } from "lucide-react";
import type { ToolDefinition } from "@/types/tool";
import type { EngineRunResult, ProcessingProgress } from "@/types/engine";
import type { RedactionBox } from "@/engines/security/redact-engine";
import { runEnginePipeline } from "@/engines/registry";
import { ensureEnginesRegistered } from "@/engines/bootstrap";
import { cleanupPdfJsDocument, openPdfJsDocument } from "@/lib/pdfjs-client";
import { FileDropzone } from "@/components/upload/FileDropzone";
import { ProcessingPipelineStatus } from "@/components/progress/ProcessingPipelineStatus";
import { OutputDownloadPanel } from "@/components/download/OutputDownloadPanel";

export function RedactPdfWorkspace({ tool }: { tool: ToolDefinition }) {
  const [file, setFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [boxes, setBoxes] = useState<RedactionBox[]>([]);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(
    null
  );
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number } | null>(
    null
  );

  const [progress, setProgress] = useState<ProcessingProgress>({
    stage: "IDLE",
    percent: 0,
    message: "",
  });
  const [result, setResult] = useState<EngineRunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!pdfBytes) return;
    let cancelled = false;
    async function render() {
      if (!pdfBytes) return;
      const pdfjsDoc = await openPdfJsDocument(pdfBytes);
      if (cancelled) {
        await cleanupPdfJsDocument(pdfjsDoc);
        return;
      }
      setPageCount(pdfjsDoc.numPages);
      const page = await pdfjsDoc.getPage(Math.min(currentPage, pdfjsDoc.numPages));
      const viewport = page.getViewport({ scale: 1.15 });
      const canvas = canvasRef.current;
      if (canvas && !cancelled) {
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, canvas, viewport }).promise;
        }
      }
      page.cleanup();
      await cleanupPdfJsDocument(pdfjsDoc);
    }
    void render();
    return () => {
      cancelled = true;
    };
  }, [pdfBytes, currentPage]);

  const toNorm = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = overlayRef.current?.getBoundingClientRect();
    if (!r || r.width === 0 || r.height === 0) return { x: 0, y: 0 };
    return {
      x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    };
  };

  const applyRedaction = async () => {
    if (!file) return;
    ensureEnginesRegistered();
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const res = await runEnginePipeline(
        "redact-pdf",
        [file],
        { boxes, dpi: 200 },
        (p) => setProgress(p),
        new AbortController().signal
      );
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Redaction failed.");
    } finally {
      setRunning(false);
    }
  };

  const pageBoxes = boxes.filter((b) => b.pageNumber === currentPage);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
        <strong>True Permanent Redaction:</strong> Affected pages are flattened into pixels with selected regions permanently destroyed before rebuilding the PDF. Underlying text cannot be copied or extracted afterward.
      </div>

      {!file ? (
        <FileDropzone
          accept={tool.acceptAttribute}
          allowedExtensions={tool.inputFormats}
          maxFileSizeMB={tool.maxFileSizeMB}
          allowMultiple={false}
          onFilesAccepted={async (accepted) => {
            const f = accepted[0];
            setFile(f);
            setPdfBytes(new Uint8Array(await f.arrayBuffer()));
            setCurrentPage(1);
            setBoxes([]);
            setResult(null);
            setError(null);
          }}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs">
            <span className="font-medium text-slate-700">
              Drag rectangles over confidential text or images ({boxes.length} total box(es))
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={boxes.length === 0}
                onClick={() => setBoxes((b) => b.slice(0, -1))}
                className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 font-medium disabled:opacity-40"
              >
                <Undo2 className="h-3.5 w-3.5" /> Undo Box
              </button>
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="rounded border border-slate-300 bg-white p-1 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="font-semibold">
                Page {currentPage} / {pageCount || 1}
              </span>
              <button
                type="button"
                disabled={currentPage >= pageCount}
                onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))}
                className="rounded border border-slate-300 bg-white p-1 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex justify-center overflow-auto rounded-xl border border-slate-300 bg-slate-200/70 p-4 max-h-[40rem]">
            <div className="relative inline-block bg-white shadow-md">
              <canvas ref={canvasRef} className="block" />
              <div
                ref={overlayRef}
                onPointerDown={(e) => {
                  const pt = toNorm(e);
                  setDragStart(pt);
                  setDragCurrent(pt);
                }}
                onPointerMove={(e) => {
                  if (dragStart) setDragCurrent(toNorm(e));
                }}
                onPointerUp={() => {
                  if (!dragStart || !dragCurrent) return;
                  const x = Math.min(dragStart.x, dragCurrent.x);
                  const y = Math.min(dragStart.y, dragCurrent.y);
                  const width = Math.abs(dragCurrent.x - dragStart.x);
                  const height = Math.abs(dragCurrent.y - dragStart.y);
                  if (width > 0.01 && height > 0.01) {
                    setBoxes((prev) => [
                      ...prev,
                      {
                        id: `${Date.now()}-${Math.random()}`,
                        pageNumber: currentPage,
                        x,
                        y,
                        width,
                        height,
                      },
                    ]);
                  }
                  setDragStart(null);
                  setDragCurrent(null);
                }}
                className="absolute inset-0 cursor-crosshair touch-none"
              >
                <svg className="h-full w-full pointer-events-none">
                  {pageBoxes.map((b) => (
                    <rect
                      key={b.id}
                      x={`${b.x * 100}%`}
                      y={`${b.y * 100}%`}
                      width={`${b.width * 100}%`}
                      height={`${b.height * 100}%`}
                      fill="#000000"
                      fillOpacity={0.85}
                      stroke="#dc2626"
                      strokeWidth={2}
                    />
                  ))}
                  {dragStart && dragCurrent && (
                    <rect
                      x={`${Math.min(dragStart.x, dragCurrent.x) * 100}%`}
                      y={`${Math.min(dragStart.y, dragCurrent.y) * 100}%`}
                      width={`${Math.abs(dragCurrent.x - dragStart.x) * 100}%`}
                      height={`${Math.abs(dragCurrent.y - dragStart.y) * 100}%`}
                      fill="#000000"
                      fillOpacity={0.5}
                      stroke="#dc2626"
                      strokeDasharray="4"
                    />
                  )}
                </svg>
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={running || boxes.length === 0}
              onClick={applyRedaction}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:bg-slate-300"
            >
              <EyeOff className="h-4 w-4" />
              {running ? "Redacting Permanently..." : "Apply Permanent Redaction"}
            </button>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setPdfBytes(null);
                setBoxes([]);
                setResult(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>

          <ProcessingPipelineStatus progress={progress} isRunning={running} />
          {result && (
            <OutputDownloadPanel result={result} zipBaseName="redacted-pdf" />
          )}
        </div>
      )}
    </div>
  );
}
