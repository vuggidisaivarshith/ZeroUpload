"use client";

import { ArrowDown, ArrowUp, FileText, Trash2, X } from "lucide-react";
import { formatBytes } from "@/lib/format";
import { sanitizeFilename } from "@/lib/file-validation";

export interface FileQueueListProps {
  files: File[];
  allowReorder?: boolean;
  disabled?: boolean;
  onRemove: (index: number) => void;
  onMove?: (fromIndex: number, toIndex: number) => void;
  onClearAll: () => void;
}

export function FileQueueList({
  files,
  allowReorder = true,
  disabled = false,
  onRemove,
  onMove,
  onClearAll,
}: FileQueueListProps) {
  if (files.length === 0) return null;

  const totalSize = files.reduce((sum, f) => sum + f.size, 0);

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div className="text-sm font-semibold text-slate-900">
          Selected Files ({files.length}){" "}
          <span className="ml-1 text-xs font-normal text-slate-500">
            • {formatBytes(totalSize)} total
          </span>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={onClearAll}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear All
        </button>
      </div>

      <ul className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
        {files.map((file, idx) => {
          const ext = file.name.split(".").pop()?.toUpperCase() || "FILE";
          return (
            <li
              key={`${file.name}-${file.size}-${file.lastModified}-${idx}`}
              className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">
                    {sanitizeFilename(file.name)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {ext} • {formatBytes(file.size)}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {allowReorder && onMove && files.length > 1 && (
                  <>
                    <button
                      type="button"
                      disabled={disabled || idx === 0}
                      aria-label={`Move ${file.name} up`}
                      onClick={() => onMove(idx, idx - 1)}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={disabled || idx === files.length - 1}
                      aria-label={`Move ${file.name} down`}
                      onClick={() => onMove(idx, idx + 1)}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`Remove ${file.name}`}
                  onClick={() => onRemove(idx)}
                  className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
