"use client";

import { useState } from "react";
import { Plus, RotateCcw, Save } from "lucide-react";
import type { ToolDefinition } from "@/types/tool";
import type { EngineRunResult, ProcessingProgress } from "@/types/engine";
import {
  inspectPdfFormFields,
  type DetectedFormField,
  type NewFormFieldSpec,
} from "@/engines/editor/pdf-forms-engine";
import { runEnginePipeline } from "@/engines/registry";
import { ensureEnginesRegistered } from "@/engines/bootstrap";
import { FileDropzone } from "@/components/upload/FileDropzone";
import { ProcessingPipelineStatus } from "@/components/progress/ProcessingPipelineStatus";
import { OutputDownloadPanel } from "@/components/download/OutputDownloadPanel";

export function PdfFormsWorkspace({ tool }: { tool: ToolDefinition }) {
  const [file, setFile] = useState<File | null>(null);
  const [detectedFields, setDetectedFields] = useState<DetectedFormField[]>([]);
  const [fieldValues, setFieldValues] = useState<
    Record<string, string | boolean>
  >({});
  const [newFields, setNewFields] = useState<NewFormFieldSpec[]>([]);
  const [flatten, setFlatten] = useState(false);

  const [newName, setNewName] = useState("FullName");
  const [newKind, setNewKind] = useState<"text" | "checkbox">("text");
  const [newPage, setNewPage] = useState(1);

  const [progress, setProgress] = useState<ProcessingProgress>({
    stage: "IDLE",
    percent: 0,
    message: "",
  });
  const [result, setResult] = useState<EngineRunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const handleLoadFile = async (accepted: File[]) => {
    const f = accepted[0];
    setFile(f);
    setResult(null);
    setError(null);
    setNewFields([]);
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const fields = await inspectPdfFormFields(bytes, f.name);
      setDetectedFields(fields);
      const initVals: Record<string, string | boolean> = {};
      fields.forEach((fld) => {
        initVals[fld.name] = fld.value;
      });
      setFieldValues(initVals);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not inspect form fields."
      );
    }
  };

  const handleSave = async () => {
    if (!file) return;
    ensureEnginesRegistered();
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const res = await runEnginePipeline(
        "pdf-forms",
        [file],
        { fieldValues, newFields, flatten },
        (p) => setProgress(p),
        new AbortController().signal
      );
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Form save failed.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      {!file ? (
        <FileDropzone
          accept={tool.acceptAttribute}
          allowedExtensions={tool.inputFormats}
          maxFileSizeMB={tool.maxFileSizeMB}
          allowMultiple={false}
          onFilesAccepted={(accepted) => void handleLoadFile(accepted)}
        />
      ) : (
        <div className="space-y-6">
          {/* Existing AcroForm Fields */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h2 className="text-sm font-bold text-slate-900">
              Existing PDF Form Fields ({detectedFields.length})
            </h2>
            {detectedFields.length === 0 ? (
              <p className="mt-1 text-xs text-slate-600">
                No existing AcroForm fields found in this PDF. You can create new fillable fields below.
              </p>
            ) : (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {detectedFields.map((fld) => (
                  <div
                    key={fld.name}
                    className="rounded-lg border border-slate-200 bg-white p-3"
                  >
                    <label className="block text-xs font-semibold text-slate-700">
                      {fld.name} ({fld.kind})
                    </label>
                    {fld.kind === "checkbox" ? (
                      <input
                        type="checkbox"
                        checked={Boolean(fieldValues[fld.name])}
                        onChange={(e) =>
                          setFieldValues((prev) => ({
                            ...prev,
                            [fld.name]: e.target.checked,
                          }))
                        }
                        className="mt-2 h-4 w-4"
                      />
                    ) : fld.kind === "dropdown" || fld.kind === "radio" ? (
                      <select
                        value={String(fieldValues[fld.name] ?? "")}
                        onChange={(e) =>
                          setFieldValues((prev) => ({
                            ...prev,
                            [fld.name]: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
                      >
                        <option value="">— Select —</option>
                        {(fld.options ?? []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={String(fieldValues[fld.name] ?? "")}
                        onChange={(e) =>
                          setFieldValues((prev) => ({
                            ...prev,
                            [fld.name]: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Create New Fillable Fields */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-bold text-slate-900">
              Add New Fillable Form Fields ({newFields.length})
            </h2>
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Field Name
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="mt-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Type
                </label>
                <select
                  value={newKind}
                  onChange={(e) =>
                    setNewKind(e.target.value as "text" | "checkbox")
                  }
                  className="mt-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                >
                  <option value="text">Text Field</option>
                  <option value="checkbox">Checkbox</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Page #
                </label>
                <input
                  type="number"
                  min={1}
                  value={newPage}
                  onChange={(e) => setNewPage(Number(e.target.value))}
                  className="mt-1 w-20 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const idx = newFields.length;
                  setNewFields((prev) => [
                    ...prev,
                    {
                      name:
                        newName.trim() || `Field_${idx + 1}`,
                      kind: newKind,
                      pageNumber: Math.max(1, newPage),
                      x: 0.12,
                      y: Math.min(0.85, 0.15 + (idx % 10) * 0.07),
                      width: newKind === "checkbox" ? 0.035 : 0.4,
                      height: newKind === "checkbox" ? 0.03 : 0.045,
                    },
                  ]);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" /> Add Field
              </button>
            </div>
            {newFields.length > 0 && (
              <ul className="mt-3 space-y-1 text-xs text-slate-600">
                {newFields.map((nf, i) => (
                  <li key={`${nf.name}-${i}`}>
                    • {nf.name} ({nf.kind}, Page {nf.pageNumber})
                  </li>
                ))}
              </ul>
            )}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={flatten}
              onChange={(e) => setFlatten(e.target.checked)}
            />
            Flatten form fields on save (locks values permanently)
          </label>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={running}
              onClick={handleSave}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:bg-slate-300"
            >
              <Save className="h-4 w-4" />
              {running ? "Saving PDF Form..." : "Save PDF Form"}
            </button>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setDetectedFields([]);
                setNewFields([]);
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
            <OutputDownloadPanel result={result} zipBaseName="pdf-form" />
          )}
        </div>
      )}
    </div>
  );
}
