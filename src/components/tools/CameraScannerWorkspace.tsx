"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Download, Plus, RotateCcw, Trash2, VideoOff } from "lucide-react";
import type { ToolDefinition } from "@/types/tool";
import type { EngineRunResult, ProcessingProgress } from "@/types/engine";
import { runEnginePipeline } from "@/engines/registry";
import { ensureEnginesRegistered } from "@/engines/bootstrap";
import { ProcessingPipelineStatus } from "@/components/progress/ProcessingPipelineStatus";
import { OutputDownloadPanel } from "@/components/download/OutputDownloadPanel";

interface CapturedScan {
  id: string;
  previewUrl: string;
  file: File;
}

export function CameraScannerWorkspace({ tool }: { tool: ToolDefinition }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [enhanceGrayscale, setEnhanceGrayscale] = useState(true);
  const [captures, setCaptures] = useState<CapturedScan[]>([]);
  const [progress, setProgress] = useState<ProcessingProgress>({
    stage: "IDLE",
    percent: 0,
    message: "",
  });
  const [result, setResult] = useState<EngineRunResult | null>(null);
  const [running, setRunning] = useState(false);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const normalizeImageToJpeg = async (
    file: File,
    applyGrayscale: boolean
  ): Promise<File> => {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () =>
          reject(new Error(`Could not decode image "${file.name}".`));
        el.src = url;
      });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, img.naturalWidth || 1280);
      canvas.height = Math.max(1, img.naturalHeight || 960);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D context unavailable.");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (applyGrayscale) {
        ctx.filter = "grayscale(100%) contrast(135%) brightness(105%)";
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/jpeg", 0.9)
      );
      if (!blob) throw new Error("JPEG encoding failed.");
      const baseName = file.name.replace(/\.[^.]+$/, "") || "scan";
      return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera capture API is unavailable in this browser.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch (err) {
      setCameraError(
        err instanceof Error
          ? err.message
          : "Camera permission denied or no camera available. Use photo upload below instead."
      );
    }
  };

  const snapPhoto = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (enhanceGrayscale) {
      ctx.filter = "grayscale(100%) contrast(135%) brightness(105%)";
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.9)
    );
    if (!blob) return;

    const idx = captures.length + 1;
    const file = new File([blob], `scan-page-${idx}.jpg`, {
      type: "image/jpeg",
    });
    const previewUrl = URL.createObjectURL(blob);
    setCaptures((prev) => [
      ...prev,
      { id: `${Date.now()}-${idx}`, previewUrl, file },
    ]);
  };

  const handleCompilePdf = async () => {
    if (captures.length === 0) return;
    ensureEnginesRegistered();
    setRunning(true);
    setCameraError(null);
    setResult(null);
    try {
      const normalizedFiles = await Promise.all(
        captures.map((c) => normalizeImageToJpeg(c.file, enhanceGrayscale))
      );
      const res = await runEnginePipeline(
        "jpg-to-pdf",
        normalizedFiles,
        { paperSize: "A4", orientation: "auto", marginPt: 18 },
        (p) => setProgress(p),
        new AbortController().signal
      );
      setResult(res);
    } catch (err) {
      setCameraError(
        err instanceof Error ? err.message : "Failed to build scanned PDF."
      );
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {!cameraActive ? (
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              <Camera className="h-4 w-4" /> Start Camera
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={snapPhoto}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                <Camera className="h-4 w-4" /> Capture Page ({captures.length})
              </button>
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700"
              >
                <VideoOff className="h-4 w-4" /> Stop Camera
              </button>
            </>
          )}

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100">
            <Plus className="h-4 w-4" /> Add Photos Manually
            <input
              type="file"
              multiple
              accept={tool.acceptAttribute}
              className="sr-only"
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                const added = files.map((f, idx) => ({
                  id: `${Date.now()}-${idx}`,
                  previewUrl: URL.createObjectURL(f),
                  file: f,
                }));
                setCaptures((prev) => [...prev, ...added]);
                e.target.value = "";
              }}
            />
          </label>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={enhanceGrayscale}
            onChange={(e) => setEnhanceGrayscale(e.target.checked)}
          />
          Document B&amp;W contrast filter
        </label>
      </div>

      {cameraError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          {cameraError}
        </div>
      )}

      <div className={cameraActive ? "block" : "hidden"}>
        <video
          ref={videoRef}
          playsInline
          muted
          className="w-full max-h-96 rounded-xl border border-slate-300 bg-black object-contain"
        />
      </div>

      {captures.length > 0 && (
        <div>
          <h2 className="mb-2 text-sm font-bold text-slate-900">
            Captured Pages ({captures.length})
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {captures.map((cap, idx) => (
              <div
                key={cap.id}
                className="relative rounded-xl border border-slate-200 bg-slate-50 p-2"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cap.previewUrl}
                  alt={`Captured page ${idx + 1}`}
                  className="h-36 w-full rounded-lg object-cover"
                />
                <div className="mt-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">
                    Page {idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      URL.revokeObjectURL(cap.previewUrl);
                      setCaptures((prev) => prev.filter((_, i) => i !== idx));
                    }}
                    className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-600"
                    aria-label={`Delete captured page ${idx + 1}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={running}
              onClick={handleCompilePdf}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:bg-slate-300"
            >
              <Download className="h-4 w-4" />
              {running ? "Compiling PDF..." : `Create PDF (${captures.length} page(s))`}
            </button>
            <button
              type="button"
              onClick={() => {
                captures.forEach((c) => URL.revokeObjectURL(c.previewUrl));
                setCaptures([]);
                setResult(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700"
            >
              <RotateCcw className="h-4 w-4" /> Clear All
            </button>
          </div>
        </div>
      )}

      <ProcessingPipelineStatus progress={progress} isRunning={running} />
      {result && (
        <OutputDownloadPanel result={result} zipBaseName="scanned-document" />
      )}
    </div>
  );
}
