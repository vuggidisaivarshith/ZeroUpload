import type {
  DocumentEngine,
  EngineContext,
  EngineRunResult,
  ProcessingProgress,
} from "@/types/engine";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const engineMap = new Map<string, () => Promise<DocumentEngine<any>>>();

export function registerEngine<TOptions>(
  id: string,
  loader: () => Promise<DocumentEngine<TOptions>>
): void {
  engineMap.set(id, loader);
}

export function hasRegisteredEngine(id: string): boolean {
  return engineMap.has(id);
}

export function listRegisteredEngineIds(): string[] {
  return Array.from(engineMap.keys());
}

export async function runEnginePipeline<TOptions = Record<string, unknown>>(
  engineId: string,
  files: File[],
  options: TOptions,
  onProgress: (progress: ProcessingProgress) => void,
  signal: AbortSignal
): Promise<EngineRunResult> {
  const startedAt = performance.now();

  if (files.length === 0) {
    throw new Error("Please select at least one file before starting.");
  }

  onProgress({
    stage: "FILE_SELECTED",
    percent: 5,
    message: `${files.length} file${files.length > 1 ? "s" : ""} queued locally`,
    totalFiles: files.length,
  });

  const loader = engineMap.get(engineId);
  if (!loader) {
    throw new Error(
      `The "${engineId}" processing engine is not yet implemented in this build.`
    );
  }

  if (signal.aborted) {
    throw new DOMException("Processing cancelled by user.", "AbortError");
  }

  onProgress({
    stage: "LOADING_ENGINE",
    percent: 15,
    message: "Loading local browser processing engine...",
    totalFiles: files.length,
  });

  const engine = await loader();

  try {
    if (signal.aborted) {
      throw new DOMException("Processing cancelled by user.", "AbortError");
    }

    onProgress({
      stage: "FILE_VALIDATED",
      percent: 25,
      message: "Validating file headers and local memory limits...",
      totalFiles: files.length,
    });

    await engine.validateInput(files, options);

    const context: EngineContext = {
      signal,
      onProgress: (p) => {
        if (!signal.aborted) {
          onProgress(p);
        }
      },
    };

    const result = await engine.process(files, options, context);

    if (signal.aborted) {
      throw new DOMException("Processing cancelled by user.", "AbortError");
    }

    onProgress({
      stage: "VALIDATING_OUTPUT",
      percent: 95,
      message: "Verifying output file integrity...",
      totalFiles: files.length,
    });

    if (!result.files || result.files.length === 0) {
      throw new Error("Processing completed without producing an output file.");
    }

    for (const out of result.files) {
      if (!out.bytes || out.bytes.byteLength === 0) {
        throw new Error(`Generated output "${out.name}" is empty (0 bytes).`);
      }
      if (out.mimeType === "application/pdf") {
        const sig = new TextDecoder("latin1").decode(
          out.bytes.subarray(0, Math.min(out.bytes.length, 32))
        );
        if (!sig.includes("%PDF-")) {
          throw new Error(
            `Generated PDF "${out.name}" failed header validation.`
          );
        }
      }
    }

    if (engine.validateOutput) {
      await engine.validateOutput(result);
    }

    const originalBytes = files.reduce((sum, f) => sum + f.size, 0);
    const processedBytes = result.files.reduce(
      (sum, f) => sum + f.bytes.byteLength,
      0
    );
    const durationMs = Math.max(1, performance.now() - startedAt);

    if (!result.stats) {
      result.stats = {
        originalBytes,
        processedBytes,
        durationMs,
      };
    }

    onProgress({
      stage: "READY_TO_DOWNLOAD",
      percent: 100,
      message: "Ready to download — processed 100% on your device.",
      totalFiles: files.length,
    });

    return result;
  } finally {
    engine.cleanup?.();
  }
}
