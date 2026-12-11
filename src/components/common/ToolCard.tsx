"use client";

import Link from "next/link";
import type { ToolDefinition } from "@/types/tool";
import { ToolIcon } from "./ToolIcon";
import { CapabilityBadge } from "./CapabilityBadge";

export function ToolCard({
  tool,
  compact = false,
}: {
  tool: ToolDefinition;
  compact?: boolean;
}) {
  return (
    <Link
      href={`/${tool.slug}`}
      className="group flex min-w-0 flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-red-300 hover:shadow-md"
    >
      <div>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 transition-colors group-hover:bg-red-600 group-hover:text-white">
            <ToolIcon name={tool.iconName} className="h-5 w-5" />
          </div>
          {!compact && <CapabilityBadge status={tool.status} />}
        </div>
        <h3 className="text-base font-semibold text-slate-900 group-hover:text-red-600 transition-colors">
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
        <span className="font-medium text-red-600 opacity-0 transition-opacity group-hover:opacity-100">
          Open →
        </span>
      </div>
    </Link>
  );
}
