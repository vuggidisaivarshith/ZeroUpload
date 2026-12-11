"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ToolDefinition } from "@/types/tool";
import { ToolWorkspace } from "./ToolWorkspace";
import {
  PdfThumbnailOrganizer,
  type ThumbnailSlot,
} from "@/components/preview/PdfThumbnailOrganizer";
import { InteractivePdfEditor } from "@/components/editor/InteractivePdfEditor";
import { RedactPdfWorkspace } from "@/components/editor/RedactPdfWorkspace";
import { PdfFormsWorkspace } from "@/components/editor/PdfFormsWorkspace";
import { CameraScannerWorkspace } from "@/components/tools/CameraScannerWorkspace";
import { BatchConvertWorkspace } from "@/components/tools/BatchConvertWorkspace";
import { SUPPORTED_OCR_LANGUAGES } from "@/lib/offline-db";

function VisualOrganizerWorkspace({ tool }: { tool: ToolDefinition }) {
  const [slots, setSlots] = useState<ThumbnailSlot[]>([]);
  const [activeFiles, setActiveFiles] = useState<File[]>([]);

  return (
    <ToolWorkspace
      tool={tool}
      defaultOptions={{}}
      renderOptions={({ files, setOptions, disabled }) => {
        return (
          <VisualOrganizerInner
            files={files}
            activeFiles={activeFiles}
            setActiveFiles={setActiveFiles}
            slots={slots}
            setSlots={setSlots}
            setOptions={setOptions}
            toolSlug={tool.slug}
            disabled={disabled}
          />
        );
      }}
    />
  );
}

function VisualOrganizerInner({
  files,
  activeFiles,
  setActiveFiles,
  slots,
  setSlots,
  setOptions,
  toolSlug,
  disabled,
}: {
  files: File[];
  activeFiles: File[];
  setActiveFiles: (f: File[]) => void;
  slots: ThumbnailSlot[];
  setSlots: React.Dispatch<React.SetStateAction<ThumbnailSlot[]>>;
  setOptions: React.Dispatch<React.SetStateAction<Record<string, unknown>>>;
  toolSlug: string;
  disabled: boolean;
}) {
  useEffect(() => {
    if (
      files.length !== activeFiles.length ||
      files.some((f, i) => f !== activeFiles[i])
    ) {
      setActiveFiles(files);
    }
  }, [files, activeFiles, setActiveFiles]);

  useEffect(() => {
    if (toolSlug === "organize-pdf") {
      setOptions((prev) => ({
        ...prev,
        plan: slots.map((s) => ({
          fileIndex: s.fileIndex,
          pageIndex: s.pageIndex,
          rotationDelta: s.rotationDelta,
        })),
      }));
    } else if (toolSlug === "reorder-pages") {
      setOptions((prev) => ({
        ...prev,
        orderIndices: slots.map((s) => s.pageIndex),
      }));
    }
  }, [slots, toolSlug, setOptions]);

  return (
    <PdfThumbnailOrganizer
      files={activeFiles}
      slots={slots}
      setSlots={setSlots}
      mode="organize"
      disabled={disabled}
    />
  );
}

export function ToolWorkspaceRouter({ tool }: { tool: ToolDefinition }) {
  if (tool.slug === "edit-pdf") {
    return <InteractivePdfEditor tool={tool} />;
  }
  if (tool.slug === "redact-pdf") {
    return <RedactPdfWorkspace tool={tool} />;
  }
  if (tool.slug === "pdf-forms") {
    return <PdfFormsWorkspace tool={tool} />;
  }
  if (tool.slug === "scan-to-pdf") {
    return <CameraScannerWorkspace tool={tool} />;
  }
  if (tool.slug === "batch-convert") {
    return <BatchConvertWorkspace tool={tool} />;
  }
  if (tool.slug === "organize-pdf" || tool.slug === "reorder-pages") {
    return <VisualOrganizerWorkspace tool={tool} />;
  }

  if (tool.slug === "split-pdf") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{ mode: "every-page", interval: 1, ranges: "1-2, 3-4" }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Split Mode
              </label>
              <select
                disabled={disabled}
                value={String(options.mode ?? "every-page")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, mode: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="every-page">Every page into separate PDF</option>
                <option value="interval">Fixed page interval</option>
                <option value="ranges">Custom page ranges</option>
              </select>
            </div>
            {options.mode === "interval" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Pages per split
                </label>
                <input
                  type="number"
                  min={1}
                  disabled={disabled}
                  value={Number(options.interval ?? 1)}
                  onChange={(e) =>
                    setOptions((p) => ({
                      ...p,
                      interval: Number(e.target.value),
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            )}
            {options.mode === "ranges" && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Comma-separated range groups (e.g. 1-3, 4-6, 7)
                </label>
                <input
                  type="text"
                  disabled={disabled}
                  value={String(options.ranges ?? "")}
                  onChange={(e) =>
                    setOptions((p) => ({ ...p, ranges: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            )}
          </div>
        )}
      />
    );
  }

  if (tool.slug === "extract-pages" || tool.slug === "delete-pages") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{ ranges: "1" }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {tool.slug === "extract-pages"
                ? 'Pages to extract (e.g. "1-3, 5, odd")'
                : 'Pages to delete (e.g. "2, 4-6")'}
            </label>
            <input
              type="text"
              disabled={disabled}
              value={String(options.ranges ?? "1")}
              onChange={(e) =>
                setOptions((p) => ({ ...p, ranges: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
        )}
      />
    );
  }

  if (tool.slug === "rotate-pdf") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{ angle: 90, ranges: "all" }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Rotation Angle
              </label>
              <select
                disabled={disabled}
                value={Number(options.angle ?? 90)}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, angle: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value={90}>90° Clockwise</option>
                <option value={180}>180° Upside-Down</option>
                <option value={270}>270° (90° Counter-Clockwise)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Target Pages (default: all)
              </label>
              <input
                type="text"
                disabled={disabled}
                value={String(options.ranges ?? "all")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, ranges: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}
      />
    );
  }

  if (tool.slug === "duplicate-pages") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{ ranges: "1", copies: 1, placement: "inline" }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Pages to duplicate
              </label>
              <input
                type="text"
                disabled={disabled}
                value={String(options.ranges ?? "1")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, ranges: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Extra copies
              </label>
              <input
                type="number"
                min={1}
                max={20}
                disabled={disabled}
                value={Number(options.copies ?? 1)}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, copies: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Placement
              </label>
              <select
                disabled={disabled}
                value={String(options.placement ?? "inline")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, placement: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="inline">Immediately after original</option>
                <option value="end">Append at end of document</option>
              </select>
            </div>
          </div>
        )}
      />
    );
  }

  if (tool.slug === "crop-pdf") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{ top: 24, right: 24, bottom: 24, left: 24, ranges: "all" }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="grid gap-3 sm:grid-cols-5">
            {(["top", "right", "bottom", "left"] as const).map((side) => (
              <div key={side}>
                <label className="block text-xs font-semibold capitalize text-slate-700">
                  {side} (pt)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={disabled}
                  value={Number(options[side] ?? 24)}
                  onChange={(e) =>
                    setOptions((p) => ({ ...p, [side]: Number(e.target.value) }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            ))}
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Pages
              </label>
              <input
                type="text"
                disabled={disabled}
                value={String(options.ranges ?? "all")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, ranges: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}
      />
    );
  }

  if (tool.slug === "insert-pages") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{ afterPage: 1, insertRanges: "all" }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Insert after page # in 1st PDF (0 = at start)
              </label>
              <input
                type="number"
                min={0}
                disabled={disabled}
                value={Number(options.afterPage ?? 1)}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, afterPage: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Pages from 2nd PDF (e.g. all, 1-2)
              </label>
              <input
                type="text"
                disabled={disabled}
                value={String(options.insertRanges ?? "all")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, insertRanges: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}
      />
    );
  }

  if (tool.slug === "replace-pages") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{ targetPages: "1", replacementRanges: "all" }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Pages in 1st PDF to replace (e.g. 2 or 2-3)
              </label>
              <input
                type="text"
                disabled={disabled}
                value={String(options.targetPages ?? "1")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, targetPages: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Replacement pages from 2nd PDF
              </label>
              <input
                type="text"
                disabled={disabled}
                value={String(options.replacementRanges ?? "all")}
                onChange={(e) =>
                  setOptions((p) => ({
                    ...p,
                    replacementRanges: e.target.value,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}
      />
    );
  }

  if (tool.slug === "add-blank-pages") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{ position: "end", afterPage: 1, count: 1, paperSize: "Fit" }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Position
              </label>
              <select
                disabled={disabled}
                value={String(options.position ?? "end")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, position: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="start">Before page 1</option>
                <option value="end">End of PDF</option>
                <option value="after-page">After specific page</option>
              </select>
            </div>
            {options.position === "after-page" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  After page #
                </label>
                <input
                  type="number"
                  min={1}
                  disabled={disabled}
                  value={Number(options.afterPage ?? 1)}
                  onChange={(e) =>
                    setOptions((p) => ({
                      ...p,
                      afterPage: Number(e.target.value),
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Blank Pages Count
              </label>
              <input
                type="number"
                min={1}
                max={50}
                disabled={disabled}
                value={Number(options.count ?? 1)}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, count: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Page Size
              </label>
              <select
                disabled={disabled}
                value={String(options.paperSize ?? "Fit")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, paperSize: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Fit">Match PDF dimensions</option>
                <option value="A4">A4</option>
                <option value="Letter">Letter</option>
                <option value="A3">A3</option>
                <option value="A5">A5</option>
              </select>
            </div>
          </div>
        )}
      />
    );
  }

  if (tool.slug === "add-watermark") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{
          text: "CONFIDENTIAL",
          opacity: 0.25,
          fontSize: 48,
          angle: 45,
          colorHex: "#dc2626",
          ranges: "all",
        }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Watermark Text
              </label>
              <input
                type="text"
                disabled={disabled}
                value={String(options.text ?? "CONFIDENTIAL")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, text: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Optional Logo Image (PNG/JPG)
              </label>
              <input
                type="file"
                accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                disabled={disabled}
                onChange={async (e) => {
                  const imgFile = e.target.files?.[0];
                  if (!imgFile) return;
                  const buf = new Uint8Array(await imgFile.arrayBuffer());
                  setOptions((p) => ({
                    ...p,
                    imageBytes: buf,
                    imageMimeType: imgFile.type,
                  }));
                }}
                className="mt-1 w-full text-xs text-slate-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Opacity ({Math.round(Number(options.opacity ?? 0.25) * 100)}%)
              </label>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                disabled={disabled}
                value={Number(options.opacity ?? 0.25)}
                onChange={(e) =>
                  setOptions((p) => ({
                    ...p,
                    opacity: Number(e.target.value),
                  }))
                }
                className="mt-2 w-full"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Angle (degrees)
              </label>
              <input
                type="number"
                disabled={disabled}
                value={Number(options.angle ?? 45)}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, angle: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Color
              </label>
              <input
                type="color"
                disabled={disabled}
                value={String(options.colorHex ?? "#dc2626")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, colorHex: e.target.value }))
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white p-1"
              />
            </div>
          </div>
        )}
      />
    );
  }

  if (tool.slug === "add-page-numbers") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{
          position: "bottom-center",
          format: "Page {n} of {total}",
          startNumber: 1,
          skipFirst: false,
          fontSize: 11,
        }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Position
              </label>
              <select
                disabled={disabled}
                value={String(options.position ?? "bottom-center")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, position: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="bottom-center">Bottom Center</option>
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="top-center">Top Center</option>
                <option value="top-right">Top Right</option>
                <option value="top-left">Top Left</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Format
              </label>
              <input
                type="text"
                disabled={disabled}
                value={String(options.format ?? "Page {n} of {total}")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, format: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Start Number
              </label>
              <input
                type="number"
                min={1}
                disabled={disabled}
                value={Number(options.startNumber ?? 1)}
                onChange={(e) =>
                  setOptions((p) => ({
                    ...p,
                    startNumber: Number(e.target.value),
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={Boolean(options.skipFirst ?? false)}
                  onChange={(e) =>
                    setOptions((p) => ({ ...p, skipFirst: e.target.checked }))
                  }
                />
                Skip cover page (page 1)
              </label>
            </div>
          </div>
        )}
      />
    );
  }

  if (tool.slug === "headers-footers") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{
          headerLeft: "",
          headerCenter: "",
          headerRight: "",
          footerLeft: "",
          footerCenter: "Page {{page}} of {{pages}}",
          footerRight: "",
          fontSize: 10,
        }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="grid gap-3 sm:grid-cols-3">
            {(
              [
                ["headerLeft", "Header Left"],
                ["headerCenter", "Header Center"],
                ["headerRight", "Header Right"],
                ["footerLeft", "Footer Left"],
                ["footerCenter", "Footer Center"],
                ["footerRight", "Footer Right"],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-slate-700">
                  {label}
                </label>
                <input
                  type="text"
                  disabled={disabled}
                  placeholder="Optional ({{page}}, {{pages}})"
                  value={String(options[key] ?? "")}
                  onChange={(e) =>
                    setOptions((p) => ({ ...p, [key]: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            ))}
          </div>
        )}
      />
    );
  }

  if (
    tool.slug === "jpg-to-pdf" ||
    tool.slug === "png-to-pdf" ||
    tool.slug === "svg-to-pdf" ||
    tool.slug === "tiff-to-pdf"
  ) {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{
          paperSize: "A4",
          orientation: "auto",
          marginPt: 24,
          addPageNumbers: false,
        }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Page Size
              </label>
              <select
                disabled={disabled}
                value={String(options.paperSize ?? "A4")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, paperSize: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="A4">A4</option>
                <option value="Letter">Letter</option>
                <option value="A3">A3</option>
                <option value="A5">A5</option>
                <option value="Fit">Fit to Image Size</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Orientation
              </label>
              <select
                disabled={disabled}
                value={String(options.orientation ?? "auto")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, orientation: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="auto">Auto (Match Image)</option>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Margin (pt)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                disabled={disabled}
                value={Number(options.marginPt ?? 24)}
                onChange={(e) =>
                  setOptions((p) => ({
                    ...p,
                    marginPt: Number(e.target.value),
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={Boolean(options.addPageNumbers ?? false)}
                  onChange={(e) =>
                    setOptions((p) => ({
                      ...p,
                      addPageNumbers: e.target.checked,
                    }))
                  }
                />
                Add page numbers
              </label>
            </div>
          </div>
        )}
      />
    );
  }

  if (
    tool.slug === "pdf-to-jpg" ||
    tool.slug === "pdf-to-png" ||
    tool.slug === "pdf-to-tiff"
  ) {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{ dpi: 150, quality: 0.9 }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Resolution (DPI)
              </label>
              <select
                disabled={disabled}
                value={Number(options.dpi ?? 150)}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, dpi: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value={72}>72 DPI (Compact / Web)</option>
                <option value={150}>150 DPI (Recommended)</option>
                <option value={200}>200 DPI (High Detail)</option>
                <option value={300}>300 DPI (Print Quality)</option>
              </select>
            </div>
            {tool.slug === "pdf-to-jpg" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  JPEG Quality ({Math.round(Number(options.quality ?? 0.9) * 100)}%)
                </label>
                <input
                  type="range"
                  min={0.5}
                  max={1}
                  step={0.05}
                  disabled={disabled}
                  value={Number(options.quality ?? 0.9)}
                  onChange={(e) =>
                    setOptions((p) => ({
                      ...p,
                      quality: Number(e.target.value),
                    }))
                  }
                  className="mt-2 w-full"
                />
              </div>
            )}
          </div>
        )}
      />
    );
  }

  if (tool.slug === "compress-pdf") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{ level: "recommended", stripMetadata: true }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Compression Level
              </label>
              <select
                disabled={disabled}
                value={String(options.level ?? "recommended")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, level: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="low">
                  Low Compression (Maximum Quality / Lossless)
                </option>
                <option value="recommended">
                  Recommended (Balanced Compression)
                </option>
                <option value="high">
                  High Compression (Smallest Possible File)
                </option>
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={Boolean(options.stripMetadata ?? true)}
                  onChange={(e) =>
                    setOptions((p) => ({
                      ...p,
                      stripMetadata: e.target.checked,
                    }))
                  }
                />
                Remove unnecessary document metadata
              </label>
            </div>
          </div>
        )}
      />
    );
  }

  if (tool.slug === "optimize-pdf-images") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{ dpi: 150, jpegQuality: 0.75 }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Target Image DPI
              </label>
              <select
                disabled={disabled}
                value={Number(options.dpi ?? 150)}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, dpi: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value={96}>96 DPI (Screen / Web)</option>
                <option value={150}>150 DPI (Balanced)</option>
                <option value={200}>200 DPI (High Quality)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Image Quality ({Math.round(Number(options.jpegQuality ?? 0.75) * 100)}%)
              </label>
              <input
                type="range"
                min={0.4}
                max={0.95}
                step={0.05}
                disabled={disabled}
                value={Number(options.jpegQuality ?? 0.75)}
                onChange={(e) =>
                  setOptions((p) => ({
                    ...p,
                    jpegQuality: Number(e.target.value),
                  }))
                }
                className="mt-2 w-full"
              />
            </div>
          </div>
        )}
      />
    );
  }

  if (tool.slug === "protect-pdf") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{
          userPassword: "",
          ownerPassword: "",
          algorithm: "AES-256",
          allowPrinting: true,
          allowCopying: false,
          allowModifying: false,
          allowAnnotating: false,
        }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Document Open Password
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  disabled={disabled}
                  placeholder="Enter strong password"
                  value={String(options.userPassword ?? "")}
                  onChange={(e) =>
                    setOptions((p) => ({ ...p, userPassword: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Owner Permissions Password (optional)
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  disabled={disabled}
                  placeholder="Defaults to open password"
                  value={String(options.ownerPassword ?? "")}
                  onChange={(e) =>
                    setOptions((p) => ({ ...p, ownerPassword: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Encryption Cipher
                </label>
                <select
                  disabled={disabled}
                  value={String(options.algorithm ?? "AES-256")}
                  onChange={(e) =>
                    setOptions((p) => ({ ...p, algorithm: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="AES-256">AES-256 (ISO 32000-2 Recommended)</option>
                  <option value="AES-128">AES-128 (Legacy compatibility)</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-700">
              {(
                [
                  ["allowPrinting", "Allow Printing"],
                  ["allowCopying", "Allow Text Copying"],
                  ["allowAnnotating", "Allow Comments/Annotations"],
                  ["allowModifying", "Allow Modifying"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    disabled={disabled}
                    checked={Boolean(options[key])}
                    onChange={(e) =>
                      setOptions((p) => ({ ...p, [key]: e.target.checked }))
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        )}
      />
    );
  }

  if (tool.slug === "unlock-pdf" || tool.slug === "security-inspector") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{ password: "" }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="max-w-md">
            <label className="block text-xs font-semibold text-slate-700">
              {tool.slug === "unlock-pdf"
                ? "Authorized PDF Password"
                : "Optional Password (for encrypted permission inspection)"}
            </label>
            <input
              type="password"
              autoComplete="off"
              disabled={disabled}
              placeholder="Enter PDF password"
              value={String(options.password ?? "")}
              onChange={(e) =>
                setOptions((p) => ({ ...p, password: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
        )}
      />
    );
  }

  if (tool.slug === "pdf-to-excel") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{ combineSheets: false }}
        renderOptions={({ options, setOptions, disabled }) => (
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              disabled={disabled}
              checked={Boolean(options.combineSheets ?? false)}
              onChange={(e) =>
                setOptions((p) => ({ ...p, combineSheets: e.target.checked }))
              }
            />
            Combine all pages into a single worksheet
          </label>
        )}
      />
    );
  }

  if (tool.slug === "pdf-to-pdfa") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{ conformance: "2b" }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="max-w-xs">
            <label className="block text-xs font-semibold text-slate-700">
              PDF/A Archival Conformance
            </label>
            <select
              disabled={disabled}
              value={String(options.conformance ?? "2b")}
              onChange={(e) =>
                setOptions((p) => ({ ...p, conformance: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="2b">PDF/A-2b (Recommended)</option>
              <option value="1b">PDF/A-1b (Legacy Archival)</option>
            </select>
          </div>
        )}
      />
    );
  }

  if (
    tool.slug === "word-to-pdf" ||
    tool.slug === "excel-to-pdf" ||
    tool.slug === "csv-to-pdf" ||
    tool.slug === "txt-to-pdf" ||
    tool.slug === "html-to-pdf" ||
    tool.slug === "rtf-to-pdf" ||
    tool.slug === "epub-to-pdf"
  ) {
    const defaultOrientation =
      tool.slug === "excel-to-pdf" || tool.slug === "csv-to-pdf"
        ? "landscape"
        : "portrait";
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{
          paperSize: "A4",
          orientation: defaultOrientation,
          marginPt: 42,
          addPageNumbers: true,
        }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Paper Size
              </label>
              <select
                disabled={disabled}
                value={String(options.paperSize ?? "A4")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, paperSize: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="A4">A4</option>
                <option value="Letter">Letter</option>
                <option value="A3">A3</option>
                <option value="A5">A5</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Orientation
              </label>
              <select
                disabled={disabled}
                value={String(options.orientation ?? defaultOrientation)}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, orientation: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Margins (pt)
              </label>
              <input
                type="number"
                min={18}
                max={90}
                disabled={disabled}
                value={Number(options.marginPt ?? 42)}
                onChange={(e) =>
                  setOptions((p) => ({
                    ...p,
                    marginPt: Number(e.target.value),
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={Boolean(options.addPageNumbers ?? true)}
                  onChange={(e) =>
                    setOptions((p) => ({
                      ...p,
                      addPageNumbers: e.target.checked,
                    }))
                  }
                />
                Add page numbers
              </label>
            </div>
          </div>
        )}
      />
    );
  }

  if (tool.slug === "ocr-pdf" || tool.slug === "image-to-text") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{
          languages: ["eng"],
          outputFormat: "both",
          dpi: 180,
        }}
        renderOptions={({ options, setOptions, disabled }) => {
          const selected = (options.languages as string[]) || ["eng"];
          return (
            <div className="space-y-4">
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-2">
                  Select OCR Language(s) — cache packs in{" "}
                  <Link href="/offline-manager" className="text-red-600 underline">
                    Offline Manager
                  </Link>{" "}
                  for airplane-mode use
                </span>
                <div className="flex flex-wrap gap-2">
                  {SUPPORTED_OCR_LANGUAGES.map((lang) => {
                    const checked = selected.includes(lang.code);
                    return (
                      <label
                        key={lang.code}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                          checked
                            ? "border-red-500 bg-red-50 text-red-900"
                            : "border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={disabled}
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...selected, lang.code]
                              : selected.filter((c) => c !== lang.code);
                            setOptions((p) => ({
                              ...p,
                              languages: next.length > 0 ? next : ["eng"],
                            }));
                          }}
                        />
                        {lang.name} ({lang.nativeName})
                      </label>
                    );
                  })}
                </div>
              </div>
              {tool.slug === "ocr-pdf" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Output Format
                    </label>
                    <select
                      disabled={disabled}
                      value={String(options.outputFormat ?? "both")}
                      onChange={(e) =>
                        setOptions((p) => ({
                          ...p,
                          outputFormat: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="both">
                        Searchable PDF + Extracted TXT
                      </option>
                      <option value="searchable-pdf">
                        Searchable PDF only
                      </option>
                      <option value="txt">Extracted TXT only</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Scan Render DPI
                    </label>
                    <select
                      disabled={disabled}
                      value={Number(options.dpi ?? 180)}
                      onChange={(e) =>
                        setOptions((p) => ({
                          ...p,
                          dpi: Number(e.target.value),
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value={150}>150 DPI (Faster)</option>
                      <option value={180}>180 DPI (Balanced)</option>
                      <option value={240}>240 DPI (High Accuracy)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          );
        }}
      />
    );
  }

  if (tool.slug === "extract-tables") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{ format: "xlsx" }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="max-w-xs">
            <label className="block text-xs font-semibold text-slate-700">
              Export Table Format
            </label>
            <select
              disabled={disabled}
              value={String(options.format ?? "xlsx")}
              onChange={(e) =>
                setOptions((p) => ({ ...p, format: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="xlsx">Excel Workbook (.xlsx)</option>
              <option value="csv">Comma-Separated (.csv)</option>
            </select>
          </div>
        )}
      />
    );
  }

  if (tool.slug === "summarize-pdf") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{ sentenceCount: 6 }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="max-w-xs">
            <label className="block text-xs font-semibold text-slate-700">
              Summary Key Sentences
            </label>
            <select
              disabled={disabled}
              value={Number(options.sentenceCount ?? 6)}
              onChange={(e) =>
                setOptions((p) => ({
                  ...p,
                  sentenceCount: Number(e.target.value),
                }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value={4}>Short (4 key sentences)</option>
              <option value={6}>Medium (6 key sentences)</option>
              <option value={10}>Detailed (10 key sentences)</option>
            </select>
          </div>
        )}
      />
    );
  }

  if (tool.slug === "translate-pdf") {
    return (
      <ToolWorkspace
        tool={tool}
        defaultOptions={{ sourceLang: "en", targetLang: "es" }}
        renderOptions={({ options, setOptions, disabled }) => (
          <div className="grid gap-4 sm:grid-cols-2 max-w-md">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Source Language
              </label>
              <select
                disabled={disabled}
                value={String(options.sourceLang ?? "en")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, sourceLang: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="en">English (en)</option>
                <option value="es">Spanish (es)</option>
                <option value="fr">French (fr)</option>
                <option value="de">German (de)</option>
                <option value="hi">Hindi (hi)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Target Language
              </label>
              <select
                disabled={disabled}
                value={String(options.targetLang ?? "es")}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, targetLang: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="es">Spanish (es)</option>
                <option value="fr">French (fr)</option>
                <option value="de">German (de)</option>
                <option value="hi">Hindi (hi)</option>
                <option value="en">English (en)</option>
              </select>
            </div>
          </div>
        )}
      />
    );
  }

  return <ToolWorkspace tool={tool} />;
}
