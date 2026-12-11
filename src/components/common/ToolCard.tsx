"use client";

import Link from "next/link";
import type { ToolCategoryId, ToolDefinition } from "@/types/tool";
import { ToolIcon } from "./ToolIcon";
import { CapabilityBadge } from "./CapabilityBadge";

const CATEGORY_ICON_STYLES: Record<ToolCategoryId, string> = {
  "organize-pdf": "bg-red-50 text-red-600 group-hover:bg-red-600 group-hover:text-white",
  "pdf-to-other": "bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white",
  "convert-to-pdf": "bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white",
  "compress-optimize": "bg-amber-50 text-amber-600 group-hover:bg-amber-600 group-hover:text-white",
  "edit-pdf": "bg-violet-50 text-violet-600 group-hover:bg-violet-600 group-hover:text-white",
  "ocr-extract": "bg-teal-50 text-teal-600 group-hover:bg-teal-600 group-hover:text-white",
  security: "bg-slate-100 text-slate-800 group-hover:bg-slate-800 group-hover:text-white",
  additional: "bg-sky-50 text-sky-600 group-hover:bg-sky-600 group-hover:text-white",
};

export function ToolCard({
  tool,
  compact = false,
}: {
  tool: ToolDefinition;
  compact?: boolean;
}) {
  const iconStyle =
    CATEGORY_ICON_STYLES[tool.category] ??
    "bg-red-50 text-red-600 group-hover:bg-red-600 group-hover:text-white";

  return (
    <Link
      href={`/${tool.slug}`}
      className="group flex min-w-0 flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-all duration-150 ease-out hover:-translate-y-0.5 hover:border-red-300 hover:shadow-md active:translate-y-0"
    >
      <div>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 ${iconStyle}`}
          >
            <ToolIcon name={tool.iconName} className="h-5 w-5" />
          </div>
          {!compact && <CapabilityBadge status={tool.status} />}
        </div>
        <h3 className="text-base font-semibold text-slate-900 group-hover:text-red-600 transition-colors duration-150">
          {tool.name}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 line-clamp-2">
          {tool.description}
        </p>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span className="uppercase tracking-wide font-medium">
          {tool.inputFormats.slice(0, 3).join(", ")} →{" "}
          {tool.outputFormats.slice(0, 2).join(", ")}
        </span>
        <span className="font-medium text-red-600 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
          Open →
        </span>
      </div>
    </Link>
  );
}
