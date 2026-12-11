"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  RotateCw,
  Trash2,
} from "lucide-react";
import { cleanupPdfJsDocument, openPdfJsDocument } from "@/lib/pdfjs-client";
import type { OrganizePageInstruction } from "@/engines/pdf/organize-engines";

export interface ThumbnailSlot extends OrganizePageInstruction {
  uid: string;
  label: string;
  selected?: boolean;
}

function LazyPageThumbnail({
  docBytesMap,
  fileIndex,
  pageIndex,
  rotationDelta,
}: {
  docBytesMap: Map<number, Uint8Array>;
  fileIndex: number;
  pageIndex: number;
  rotationDelta: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || rendered) return;

    let cancelled = false;
    const observer = new IntersectionObserver(
      async (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        const bytes = docBytesMap.get(fileIndex);
        if (!bytes || cancelled) return;

        try {
          const pdfDoc = await openPdfJsDocument(bytes);
          if (cancelled) {
            await cleanupPdfJsDocument(pdfDoc);
            return;
          }
          const page = await pdfDoc.getPage(pageIndex + 1);
          const baseViewport = page.getViewport({ scale: 1 });
          const targetWidth = 150;
          const scale = targetWidth / baseViewport.width;
          const viewport = page.getViewport({ scale });
          const canvas = canvasRef.current;
          if (canvas && !cancelled) {
            canvas.width = Math.round(viewport.width);
            canvas.height = Math.round(viewport.height);
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.fillStyle = "#ffffff";
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              await page.render({ canvasContext: ctx, canvas, viewport })
                .promise;
              setRendered(true);
            }
          }
          page.cleanup();
          await cleanupPdfJsDocument(pdfDoc);
        } catch {
          // Ignore thumbnail render failures on corrupted/encrypted pages
        }
      },
      { rootMargin: "160px" }
    );
    observer.observe(el);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [docBytesMap, fileIndex, pageIndex, rendered]);

  return (
    <div
      ref={containerRef}
      className="flex h-36 items-center justify-center overflow-hidden rounded-lg bg-slate-100 border border-slate-200"
    >
      <canvas
        ref={canvasRef}
        style={{ transform: `rotate(${rotationDelta}deg)` }}
        className="max-h-34 max-w-full transition-transform duration-150"
      />
    </div>
  );
}

export function PdfThumbnailOrganizer({
  files,
  slots,
  setSlots,
  mode = "organize",
  disabled = false,
}: {
  files: File[];
  slots: ThumbnailSlot[];
  setSlots: React.Dispatch<React.SetStateAction<ThumbnailSlot[]>>;
  mode?: "organize" | "select";
  disabled?: boolean;
}) {
  const [bytesMap, setBytesMap] = useState<Map<number, Uint8Array>>(new Map());
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    async function loadAll() {
      if (files.length === 0) {
        setBytesMap(new Map());
        setSlots([]);
        return;
      }
      const map = new Map<number, Uint8Array>();
      const nextSlots: ThumbnailSlot[] = [];
      for (let fIdx = 0; fIdx < files.length; fIdx++) {
        const bytes = new Uint8Array(await files[fIdx].arrayBuffer());
        if (!active) return;
        map.set(fIdx, bytes);
        try {
          const pdfDoc = await openPdfJsDocument(bytes);
          const count = pdfDoc.numPages;
          await cleanupPdfJsDocument(pdfDoc);
          for (let pIdx = 0; pIdx < count; pIdx++) {
            nextSlots.push({
              uid: `${fIdx}-${pIdx}-${Math.random().toString(36).slice(2, 7)}`,
              fileIndex: fIdx,
              pageIndex: pIdx,
              rotationDelta: 0,
              label:
                files.length > 1
                  ? `F${fIdx + 1} • P${pIdx + 1}`
                  : `Page ${pIdx + 1}`,
              selected: false,
            });
          }
        } catch {
          // Leave empty if unreadable
        }
      }
      if (active) {
        setBytesMap(map);
        setSlots(nextSlots);
      }
    }
    void loadAll();
    return () => {
      active = false;
    };
  }, [files, setSlots]);

  if (slots.length === 0) return null;

  const moveSlot = (from: number, to: number) => {
    if (to < 0 || to >= slots.length || from === to) return;
    setSlots((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  return (
    <div className="mt-4">
      <div className="mb-2 flex items-center justify-between text-xs text-slate-600">
        <span>
          {slots.length} page thumbnail(s) —{" "}
          {mode === "organize"
            ? "drag cards or use buttons to reorder, rotate, duplicate, or delete"
            : "click pages to select/deselect"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 max-h-[28rem] overflow-y-auto rounded-xl border border-slate-200 bg-white p-3">
        {slots.map((slot, idx) => (
          <div
            key={slot.uid}
            draggable={!disabled && mode === "organize"}
            onDragStart={() => setDragIdx(idx)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragIdx !== null && dragIdx !== idx) {
                moveSlot(dragIdx, idx);
              }
              setDragIdx(null);
            }}
            onClick={() => {
              if (mode === "select" && !disabled) {
                setSlots((prev) =>
                  prev.map((s, i) =>
                    i === idx ? { ...s, selected: !s.selected } : s
                  )
                );
              }
            }}
            className={`group flex flex-col rounded-xl border p-2 transition-all ${
              slot.selected
                ? "border-red-500 bg-red-50/70 ring-1 ring-red-500"
                : "border-slate-200 bg-slate-50/60 hover:border-slate-300"
            } ${mode === "select" ? "cursor-pointer" : "cursor-grab"}`}
          >
            <LazyPageThumbnail
              key={`${slot.fileIndex}-${slot.pageIndex}`}
              docBytesMap={bytesMap}
              fileIndex={slot.fileIndex}
              pageIndex={slot.pageIndex}
              rotationDelta={slot.rotationDelta}
            />

            <div className="mt-2 flex items-center justify-between gap-1 text-[11px] font-semibold text-slate-700">
              <span className="truncate">{slot.label}</span>
              {slot.rotationDelta !== 0 && (
                <span className="text-red-600">
                  {((slot.rotationDelta % 360) + 360) % 360}°
                </span>
              )}
            </div>

            {mode === "organize" && (
              <div className="mt-1.5 flex items-center justify-between gap-1 border-t border-slate-200 pt-1.5">
                <button
                  type="button"
                  disabled={disabled || idx === 0}
                  title="Move left"
                  onClick={() => moveSlot(idx, idx - 1)}
                  className="rounded p-1 text-slate-600 hover:bg-white disabled:opacity-30"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={disabled || idx === slots.length - 1}
                  title="Move right"
                  onClick={() => moveSlot(idx, idx + 1)}
                  className="rounded p-1 text-slate-600 hover:bg-white disabled:opacity-30"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  title="Rotate 90°"
                  onClick={() =>
                    setSlots((prev) =>
                      prev.map((s, i) =>
                        i === idx
                          ? { ...s, rotationDelta: (s.rotationDelta + 90) % 360 }
                          : s
                      )
                    )
                  }
                  className="rounded p-1 text-slate-600 hover:bg-white"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  title="Duplicate page"
                  onClick={() =>
                    setSlots((prev) => {
                      const next = [...prev];
                      next.splice(idx + 1, 0, {
                        ...slot,
                        uid: `${slot.uid}-dup-${Date.now()}`,
                      });
                      return next;
                    })
                  }
                  className="rounded p-1 text-slate-600 hover:bg-white"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={disabled || slots.length <= 1}
                  title="Remove page"
                  onClick={() =>
                    setSlots((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
