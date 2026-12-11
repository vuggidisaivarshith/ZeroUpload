"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, FileUp, ShieldCheck } from "lucide-react";
import { TOOLS_REGISTRY } from "@/config/tools-registry";
import { siteConfig } from "@/config/site";

export function QuickHomeRouter() {
  const router = useRouter();
  const [selectedSlug, setSelectedSlug] = useState("merge-pdf");

  const handleQuickPick = (file: File | undefined) => {
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (ext === "pdf") {
      router.push(`/${selectedSlug}`);
    } else if (ext === "jpg" || ext === "jpeg") {
      router.push("/jpg-to-pdf");
    } else if (ext === "png") {
      router.push("/png-to-pdf");
    } else if (ext === "svg") {
      router.push("/svg-to-pdf");
    } else if (ext === "tif" || ext === "tiff") {
      router.push("/tiff-to-pdf");
    } else if (ext === "webp") {
      router.push("/image-to-text");
    } else if (ext === "docx") {
      router.push("/word-to-pdf");
    } else if (ext === "xlsx") {
      router.push("/excel-to-pdf");
    } else if (ext === "pptx") {
      router.push("/ppt-to-pdf");
    } else if (ext === "txt" || ext === "md") {
      router.push("/txt-to-pdf");
    } else if (ext === "csv") {
      router.push("/csv-to-pdf");
    } else if (ext === "html" || ext === "htm") {
      router.push("/html-to-pdf");
    } else if (ext === "rtf") {
      router.push("/rtf-to-pdf");
    } else if (ext === "epub") {
      router.push("/epub-to-pdf");
    } else {
      router.push("/tools");
    }
  };

  return (
    <div className="mx-auto mt-8 w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
        <div className="w-full min-w-0 flex-1">
          <label
            htmlFor="quick-tool-select"
            className="block text-left text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            Quick Tool Launcher
          </label>
          <select
            id="quick-tool-select"
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
            className="mt-1 block w-full min-w-0 max-w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-red-500 focus:outline-none"
          >
            {TOOLS_REGISTRY.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.shortTitle} ({t.inputFormats[0]?.toUpperCase()} →{" "}
                {t.outputFormats[0]?.toUpperCase()})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end gap-2 sm:pt-5">
          <button
            type="button"
            onClick={() => router.push(`/${selectedSlug}`)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 sm:w-auto"
          >
            Open Tool
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-700 hover:border-red-400 hover:bg-red-50/40">
        <FileUp className="h-4 w-4 text-red-600" aria-hidden="true" />
        <span>
          Or pick any PDF, Word, Excel, PowerPoint, JPG, or PNG to jump straight to its local converter
        </span>
        <input
          type="file"
          className="sr-only"
          accept=".pdf,.docx,.xlsx,.pptx,.jpg,.jpeg,.png,.svg,.tif,.tiff,.txt,.md,.csv,.html,.htm,.rtf,.epub,.webp"
          onChange={(e) => handleQuickPick(e.target.files?.[0])}
        />
      </label>

      <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-medium text-emerald-800">
        <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
        {siteConfig.privacyStatement}
      </p>
    </div>
  );
}
