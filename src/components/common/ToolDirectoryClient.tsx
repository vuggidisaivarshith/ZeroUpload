"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { TOOL_CATEGORIES, TOOLS_REGISTRY } from "@/config/tools-registry";
import type { ToolCategoryId } from "@/types/tool";
import { ToolCard } from "./ToolCard";

export function ToolDirectoryClient({
  initialCategory = "all",
}: {
  initialCategory?: string;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>(initialCategory);
  const [onlyOperational, setOnlyOperational] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS_REGISTRY.filter((tool) => {
      if (category !== "all" && tool.category !== (category as ToolCategoryId)) {
        return false;
      }
      if (onlyOperational && tool.status === "not-yet-implemented") {
        return false;
      }
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.inputFormats.some((f) => f.includes(q)) ||
        tool.outputFormats.some((f) => f.includes(q))
      );
    });
  }, [query, category, onlyOperational]);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools (e.g. Merge PDF, PDF to Word, OCR, Compress)..."
            aria-label="Search document tools"
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-500 focus:outline-none"
          />
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 select-none">
          <input
            type="checkbox"
            checked={onlyOperational}
            onChange={(e) => setOnlyOperational(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
          />
          Show operational tools only
        </label>
      </div>

      <div className="mb-8 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategory("all")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            category === "all"
              ? "bg-red-600 text-white"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          All ({TOOLS_REGISTRY.length})
        </button>
        {TOOL_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              category === cat.id
                ? "bg-red-600 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          No tools matched &ldquo;{query}&rdquo;. Try clearing your search filter.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      )}
    </div>
  );
}
