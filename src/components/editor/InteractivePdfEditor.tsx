"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Circle,
  Eraser,
  Highlighter,
  ImagePlus,
  MessageSquare,
  Minus,
  PenLine,
  Pencil,
  Redo2,
  RotateCcw,
  Save,
  Square,
  Strikethrough,
  Type,
  Underline,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { ToolDefinition } from "@/types/tool";
import type { EngineRunResult, ProcessingProgress } from "@/types/engine";
import type {
  EditorAnnotation,
  EditorToolType,
} from "@/engines/editor/pdf-editor-engine";
import { runEnginePipeline } from "@/engines/registry";
import { ensureEnginesRegistered } from "@/engines/bootstrap";
import { cleanupPdfJsDocument, openPdfJsDocument } from "@/lib/pdfjs-client";
import { FileDropzone } from "@/components/upload/FileDropzone";
import { ProcessingPipelineStatus } from "@/components/progress/ProcessingPipelineStatus";
import { OutputDownloadPanel } from "@/components/download/OutputDownloadPanel";

const TOOL_BUTTONS: Array<{
  id: EditorToolType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "text", label: "Add Text", icon: Type },
  { id: "highlight", label: "Highlight", icon: Highlighter },
  { id: "underline", label: "Underline", icon: Underline },
  { id: "strikethrough", label: "Strike", icon: Strikethrough },
  { id: "draw", label: "Draw", icon: Pencil },
  { id: "rect", label: "Rectangle", icon: Square },
  { id: "ellipse", label: "Circle", icon: Circle },
  { id: "arrow", label: "Arrow", icon: ArrowRight },
  { id: "comment", label: "Comment", icon: MessageSquare },
  { id: "image", label: "Image", icon: ImagePlus },
  { id: "signature", label: "Signature", icon: PenLine },
];

export function InteractivePdfEditor({ tool }: { tool: ToolDefinition }) {
  const [file, setFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1.1);
  const [canvasDims, setCanvasDims] = useState({ width: 650, height: 900 });

  const [activeTool, setActiveTool] = useState<EditorToolType>("text");
  const [colorHex, setColorHex] = useState("#dc2626");
  const [fontSize, setFontSize] = useState(16);
  const [textDraft, setTextDraft] = useState("Sample Text");

  const [annotations, setAnnotations] = useState<EditorAnnotation[]>([]);
  const [redoStack, setRedoStack] = useState<EditorAnnotation[][]>([]);
  const [history, setHistory] = useState<EditorAnnotation[][]>([]);

  const [pendingImg, setPendingImg] = useState<{
    bytes: Uint8Array;
    mimeType: string;
  } | null>(null);
  const [sigModalOpen, setSigModalOpen] = useState(false);

  const [isDrawing, setIsDrawing] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(
    null
  );
  const [draftPoints, setDraftPoints] = useState<
    Array<{ x: number; y: number }>
  >([]);
  const [draftCurrent, setDraftCurrent] = useState<{
    x: number;
    y: number;
  } | null>(null);

  const [progress, setProgress] = useState<ProcessingProgress>({
    stage: "IDLE",
    percent: 0,
    message: "",
  });
  const [result, setResult] = useState<EngineRunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const pageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sigDrawingRef = useRef(false);
  const imgInputRef = useRef<HTMLInputElement | null>(null);

  const commitAnnotations = (next: EditorAnnotation[]) => {
    setHistory((h) => [...h, annotations]);
    setRedoStack([]);
    setAnnotations(next);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setRedoStack((r) => [...r, annotations]);
    setAnnotations(prev);
    setHistory((h) => h.slice(0, -1));
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setHistory((h) => [...h, annotations]);
    setAnnotations(next);
    setRedoStack((r) => r.slice(0, -1));
  };

  useEffect(() => {
    if (!pdfBytes) return;
    let cancelled = false;
    async function renderPage() {
      if (!pdfBytes) return;
      try {
        const pdfjsDoc = await openPdfJsDocument(pdfBytes);
        if (cancelled) {
          await cleanupPdfJsDocument(pdfjsDoc);
          return;
        }
        setPageCount(pdfjsDoc.numPages);
        const page = await pdfjsDoc.getPage(
          Math.min(currentPage, pdfjsDoc.numPages)
        );
        const viewport = page.getViewport({ scale: zoom });
        const canvas = pageCanvasRef.current;
        if (canvas && !cancelled) {
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, canvas, viewport }).promise;
            if (!cancelled) {
              setCanvasDims({ width: canvas.width, height: canvas.height });
            }
          }
        }
        page.cleanup();
        await cleanupPdfJsDocument(pdfjsDoc);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to render PDF page."
          );
        }
      }
    }
    void renderPage();
    return () => {
      cancelled = true;
    };
  }, [pdfBytes, currentPage, zoom]);

  const getNormalizedCoords = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = getNormalizedCoords(e);

    if (activeTool === "text" || activeTool === "comment") {
      if (!textDraft.trim()) return;
      commitAnnotations([
        ...annotations,
        {
          id: `${Date.now()}-${Math.random()}`,
          pageNumber: currentPage,
          type: activeTool,
          x: pt.x,
          y: pt.y,
          text: textDraft.trim(),
          fontSize,
          colorHex,
        },
      ]);
      return;
    }

    if (activeTool === "image" || activeTool === "signature") {
      if (!pendingImg) {
        if (activeTool === "signature") setSigModalOpen(true);
        else imgInputRef.current?.click();
        return;
      }
      commitAnnotations([
        ...annotations,
        {
          id: `${Date.now()}-${Math.random()}`,
          pageNumber: currentPage,
          type: activeTool,
          x: pt.x,
          y: pt.y,
          width: 0.24,
          height: 0.1,
          imageBytes: pendingImg.bytes,
          imageMimeType: pendingImg.mimeType,
        },
      ]);
      return;
    }

    setIsDrawing(true);
    setDragStart(pt);
    setDraftCurrent(pt);
    if (activeTool === "draw") {
      setDraftPoints([pt]);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDrawing) return;
    const pt = getNormalizedCoords(e);
    setDraftCurrent(pt);
    if (activeTool === "draw") {
      setDraftPoints((prev) => [...prev, pt]);
    }
  };

  const handlePointerUp = () => {
    if (!isDrawing || !dragStart || !draftCurrent) return;
    setIsDrawing(false);

    if (activeTool === "draw" && draftPoints.length >= 2) {
      commitAnnotations([
        ...annotations,
        {
          id: `${Date.now()}-${Math.random()}`,
          pageNumber: currentPage,
          type: "draw",
          x: draftPoints[0].x,
          y: draftPoints[0].y,
          points: draftPoints,
          colorHex,
          strokeWidth: 2,
        },
      ]);
    } else if (
      activeTool === "arrow" ||
      activeTool === "underline" ||
      activeTool === "strikethrough"
    ) {
      commitAnnotations([
        ...annotations,
        {
          id: `${Date.now()}-${Math.random()}`,
          pageNumber: currentPage,
          type: activeTool,
          x: dragStart.x,
          y: dragStart.y,
          x2: draftCurrent.x,
          y2: activeTool === "arrow" ? draftCurrent.y : dragStart.y,
          colorHex,
          strokeWidth: 2,
        },
      ]);
    } else if (
      activeTool === "highlight" ||
      activeTool === "rect" ||
      activeTool === "ellipse"
    ) {
      const x = Math.min(dragStart.x, draftCurrent.x);
      const y = Math.min(dragStart.y, draftCurrent.y);
      const width = Math.max(0.03, Math.abs(draftCurrent.x - dragStart.x));
      const height = Math.max(0.02, Math.abs(draftCurrent.y - dragStart.y));
      commitAnnotations([
        ...annotations,
        {
          id: `${Date.now()}-${Math.random()}`,
          pageNumber: currentPage,
          type: activeTool,
          x,
          y,
          width,
          height,
          colorHex: activeTool === "highlight" ? "#facc15" : colorHex,
          opacity: activeTool === "highlight" ? 0.35 : 1,
        },
      ]);
    }

    setDragStart(null);
    setDraftCurrent(null);
    setDraftPoints([]);
  };

  const handleSavePdf = async () => {
    if (!file) return;
    ensureEnginesRegistered();
    setSaving(true);
    setError(null);
    setResult(null);
    try {
      const res = await runEnginePipeline(
        "edit-pdf",
        [file],
        { annotations },
        (p) => setProgress(p),
        new AbortController().signal
      );
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save edited PDF.");
    } finally {
      setSaving(false);
    }
  };

  const pageAnns = annotations.filter((a) => a.pageNumber === currentPage);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
        <strong>Honest Editor Scope:</strong> Add text, images, highlights, underline, strikethrough, freehand ink, shapes, arrows, comments, and visual signatures (drawn/image signatures are visual appearances, not X.509 cryptographic certificates). To permanently remove existing text before typing over it, use{" "}
        <Link href="/redact-pdf" className="font-semibold underline">
          Redact PDF
        </Link>
        .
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
            setAnnotations([]);
            setHistory([]);
            setRedoStack([]);
            setResult(null);
            setError(null);
          }}
        />
      ) : (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2">
            {TOOL_BUTTONS.map((tb) => {
              const Icon = tb.icon;
              const active = activeTool === tb.id;
              return (
                <button
                  key={tb.id}
                  type="button"
                  onClick={() => {
                    setActiveTool(tb.id);
                    if (tb.id === "image") imgInputRef.current?.click();
                    if (tb.id === "signature") setSigModalOpen(true);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-red-600 text-white"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tb.label}
                </button>
              );
            })}

            <input
              ref={imgInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,image/png,image/jpeg"
              className="sr-only"
              onChange={async (e) => {
                const img = e.target.files?.[0];
                if (!img) return;
                setPendingImg({
                  bytes: new Uint8Array(await img.arrayBuffer()),
                  mimeType: img.type,
                });
                e.target.value = "";
              }}
            />
          </div>

          {/* Options & Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              {(activeTool === "text" || activeTool === "comment") && (
                <>
                  <input
                    type="text"
                    value={textDraft}
                    onChange={(e) => setTextDraft(e.target.value)}
                    placeholder="Text to place on click..."
                    className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs w-44"
                  />
                  <label className="inline-flex items-center gap-1">
                    Size
                    <input
                      type="number"
                      min={8}
                      max={64}
                      value={fontSize}
                      onChange={(e) => setFontSize(Number(e.target.value))}
                      className="w-14 rounded border border-slate-300 px-1.5 py-1 text-xs"
                    />
                  </label>
                </>
              )}

              <label className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                Color
                <input
                  type="color"
                  value={colorHex}
                  onChange={(e) => setColorHex(e.target.value)}
                  className="h-6 w-8 rounded border border-slate-300 p-0.5"
                />
              </label>

              <button
                type="button"
                disabled={history.length === 0}
                onClick={handleUndo}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-medium hover:bg-slate-50 disabled:opacity-40"
              >
                <Undo2 className="h-3.5 w-3.5" /> Undo
              </button>
              <button
                type="button"
                disabled={redoStack.length === 0}
                onClick={handleRedo}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-medium hover:bg-slate-50 disabled:opacity-40"
              >
                <Redo2 className="h-3.5 w-3.5" /> Redo
              </button>
              <button
                type="button"
                disabled={pageAnns.length === 0}
                onClick={() =>
                  commitAnnotations(
                    annotations.filter((a) => a.pageNumber !== currentPage)
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-red-50 hover:text-red-700 disabled:opacity-40"
              >
                <Eraser className="h-3.5 w-3.5" /> Clear Page
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="rounded border border-slate-200 p-1 hover:bg-slate-50 disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="font-semibold tabular-nums">
                Page {currentPage} / {pageCount || 1}
              </span>
              <button
                type="button"
                disabled={currentPage >= pageCount}
                onClick={() =>
                  setCurrentPage((p) => Math.min(pageCount, p + 1))
                }
                className="rounded border border-slate-200 p-1 hover:bg-slate-50 disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.6, z - 0.15))}
                className="rounded border border-slate-200 p-1 hover:bg-slate-50"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="w-11 text-center font-medium tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.0, z + 0.15))}
                className="rounded border border-slate-200 p-1 hover:bg-slate-50"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Active tool: <strong className="text-slate-800">{activeTool}</strong>{" "}
            — Click (for text/comment/image/signature) or drag (for highlight, shapes, arrows, draw) on the page below.{" "}
            {pendingImg && (activeTool === "image" || activeTool === "signature")
              ? "Image/signature loaded — click on the page to place it."
              : ""}
          </p>

          {/* Interactive Page Viewport */}
          <div className="flex justify-center overflow-auto rounded-xl border border-slate-300 bg-slate-200/70 p-4 max-h-[42rem]">
            <div className="relative inline-block shadow-md bg-white">
              <canvas ref={pageCanvasRef} className="block" />
              <div
                ref={overlayRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                className="absolute inset-0 cursor-crosshair touch-none"
              >
                <svg className="h-full w-full pointer-events-none">
                  {pageAnns.map((ann) => {
                    if (ann.type === "text") {
                      return (
                        <text
                          key={ann.id}
                          x={`${ann.x * 100}%`}
                          y={`${ann.y * 100}%`}
                          dominantBaseline="hanging"
                          fill={ann.colorHex || "#dc2626"}
                          fontSize={(ann.fontSize ?? 16) * zoom}
                          fontFamily="Helvetica, Arial, sans-serif"
                        >
                          {ann.text}
                        </text>
                      );
                    }
                    if (ann.type === "comment") {
                      return (
                        <g key={ann.id}>
                          <rect
                            x={`${ann.x * 100}%`}
                            y={`${ann.y * 100}%`}
                            width="160"
                            height="26"
                            rx="4"
                            fill="#fef9c3"
                            stroke="#ca8a04"
                          />
                          <text
                            x={`${ann.x * 100}%`}
                            y={`${ann.y * 100}%`}
                            dx="6"
                            dy="17"
                            fontSize="11"
                            fontWeight="bold"
                            fill="#422006"
                          >
                            {`Note: ${ann.text?.slice(0, 22)}`}
                          </text>
                        </g>
                      );
                    }
                    if (ann.type === "highlight") {
                      return (
                        <rect
                          key={ann.id}
                          x={`${ann.x * 100}%`}
                          y={`${ann.y * 100}%`}
                          width={`${(ann.width ?? 0.2) * 100}%`}
                          height={`${(ann.height ?? 0.03) * 100}%`}
                          fill={ann.colorHex || "#facc15"}
                          fillOpacity={0.35}
                        />
                      );
                    }
                    if (ann.type === "rect") {
                      return (
                        <rect
                          key={ann.id}
                          x={`${ann.x * 100}%`}
                          y={`${ann.y * 100}%`}
                          width={`${(ann.width ?? 0.1) * 100}%`}
                          height={`${(ann.height ?? 0.1) * 100}%`}
                          fill="none"
                          stroke={ann.colorHex || "#dc2626"}
                          strokeWidth={2}
                        />
                      );
                    }
                    if (ann.type === "ellipse") {
                      const cx = (ann.x + (ann.width ?? 0.1) / 2) * 100;
                      const cy = (ann.y + (ann.height ?? 0.1) / 2) * 100;
                      return (
                        <ellipse
                          key={ann.id}
                          cx={`${cx}%`}
                          cy={`${cy}%`}
                          rx={`${((ann.width ?? 0.1) / 2) * 100}%`}
                          ry={`${((ann.height ?? 0.1) / 2) * 100}%`}
                          fill="none"
                          stroke={ann.colorHex || "#dc2626"}
                          strokeWidth={2}
                        />
                      );
                    }
                    if (
                      ann.type === "arrow" ||
                      ann.type === "underline" ||
                      ann.type === "strikethrough"
                    ) {
                      return (
                        <line
                          key={ann.id}
                          x1={`${ann.x * 100}%`}
                          y1={`${ann.y * 100}%`}
                          x2={`${(ann.x2 ?? ann.x) * 100}%`}
                          y2={`${(ann.y2 ?? ann.y) * 100}%`}
                          stroke={ann.colorHex || "#dc2626"}
                          strokeWidth={2}
                        />
                      );
                    }
                    if (ann.type === "draw" && ann.points) {
                      return (
                        <polyline
                          key={ann.id}
                          fill="none"
                          stroke={ann.colorHex || "#dc2626"}
                          strokeWidth={2}
                          points={ann.points
                            .map(
                              (pt) =>
                                `${pt.x * canvasDims.width},${pt.y * canvasDims.height}`
                            )
                            .join(" ")}
                        />
                      );
                    }
                    if (ann.type === "image" || ann.type === "signature") {
                      return (
                        <rect
                          key={ann.id}
                          x={`${ann.x * 100}%`}
                          y={`${ann.y * 100}%`}
                          width={`${(ann.width ?? 0.24) * 100}%`}
                          height={`${(ann.height ?? 0.1) * 100}%`}
                          fill="#fee2e2"
                          fillOpacity={0.5}
                          stroke="#dc2626"
                          strokeDasharray="4"
                        />
                      );
                    }
                    return null;
                  })}
                </svg>
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={saving || annotations.length === 0}
              onClick={handleSavePdf}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:bg-slate-300"
            >
              <Save className="h-4 w-4" />
              {saving
                ? "Saving Edited PDF..."
                : `Save Edited PDF (${annotations.length} edit${annotations.length === 1 ? "" : "s"})`}
            </button>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setPdfBytes(null);
                setAnnotations([]);
                setResult(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              Choose Another PDF
            </button>
          </div>

          <ProcessingPipelineStatus progress={progress} isRunning={saving} />
          {result && <OutputDownloadPanel result={result} zipBaseName="edited-pdf" />}
        </div>
      )}

      {/* Visual Signature Pad Modal */}
      {sigModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              Draw Visual Signature
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Creates a transparent PNG signature image to click-place on your PDF (visual appearance only).
            </p>
            <canvas
              ref={sigCanvasRef}
              width={400}
              height={160}
              onPointerDown={(e) => {
                const c = sigCanvasRef.current;
                const ctx = c?.getContext("2d");
                if (!c || !ctx) return;
                const r = c.getBoundingClientRect();
                const scaleX = r.width > 0 ? c.width / r.width : 1;
                const scaleY = r.height > 0 ? c.height / r.height : 1;
                sigDrawingRef.current = true;
                ctx.beginPath();
                ctx.lineWidth = 2.5;
                ctx.strokeStyle = "#0f172a";
                ctx.moveTo((e.clientX - r.left) * scaleX, (e.clientY - r.top) * scaleY);
              }}
              onPointerMove={(e) => {
                if (!sigDrawingRef.current) return;
                const c = sigCanvasRef.current;
                const ctx = c?.getContext("2d");
                if (!c || !ctx) return;
                const r = c.getBoundingClientRect();
                const scaleX = r.width > 0 ? c.width / r.width : 1;
                const scaleY = r.height > 0 ? c.height / r.height : 1;
                ctx.lineTo((e.clientX - r.left) * scaleX, (e.clientY - r.top) * scaleY);
                ctx.stroke();
              }}
              onPointerUp={() => {
                sigDrawingRef.current = false;
              }}
              className="mt-3 w-full rounded-xl border border-slate-300 bg-slate-50 touch-none cursor-crosshair"
            />
            <div className="mt-4 flex justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const c = sigCanvasRef.current;
                  c?.getContext("2d")?.clearRect(0, 0, c.width, c.height);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium"
              >
                <Minus className="h-3.5 w-3.5" /> Clear
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSigModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const c = sigCanvasRef.current;
                    if (!c) return;
                    c.toBlob(async (blob) => {
                      if (!blob) return;
                      setPendingImg({
                        bytes: new Uint8Array(await blob.arrayBuffer()),
                        mimeType: "image/png",
                      });
                      setSigModalOpen(false);
                    }, "image/png");
                  }}
                  className="rounded-lg bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Use Signature
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
