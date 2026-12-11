export type CapabilityStatus =
  | "fully-supported"
  | "supported-with-limitations"
  | "not-yet-implemented";

export type ProcessingStage =
  | "IDLE"
  | "FILE_SELECTED"
  | "FILE_VALIDATED"
  | "LOADING_ENGINE"
  | "PROCESSING"
  | "VALIDATING_OUTPUT"
  | "READY_TO_DOWNLOAD"
  | "ERROR"
  | "CANCELLED";

export interface ProcessingProgress {
  stage: ProcessingStage;
  percent: number;
  message: string;
  currentFileIndex?: number;
  totalFiles?: number;
}

export interface EngineOutputFile {
  name: string;
  mimeType: string;
  bytes: Uint8Array;
  pageCount?: number;
  width?: number;
  height?: number;
  meta?: Record<string, string | number | boolean>;
}

export interface EngineRunResult {
  files: EngineOutputFile[];
  summary?: string;
  warnings?: string[];
  stats?: {
    originalBytes: number;
    processedBytes: number;
    reductionPercent?: number;
    durationMs: number;
    pagesProcessed?: number;
  };
  extraTextOutput?: string;
  extraJsonOutput?: unknown;
}

export interface EngineContext {
  onProgress: (progress: ProcessingProgress) => void;
  signal: AbortSignal;
}

export interface DocumentEngine<TOptions = Record<string, unknown>> {
  id: string;
  validateInput: (files: File[], options?: TOptions) => Promise<void>;
  process: (
    files: File[],
    options: TOptions,
    context: EngineContext
  ) => Promise<EngineRunResult>;
  validateOutput?: (result: EngineRunResult) => Promise<void>;
  cleanup?: () => void;
}

export interface BatchItemState {
  id: string;
  file: File;
  stage: ProcessingStage;
  percent: number;
  message: string;
  result?: EngineRunResult;
  error?: string;
}
