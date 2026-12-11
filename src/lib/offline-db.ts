export interface OcrLanguageMeta {
  code: string;
  name: string;
  nativeName: string;
  approxSizeMB: number;
}

export const SUPPORTED_OCR_LANGUAGES: OcrLanguageMeta[] = [
  { code: "eng", name: "English", nativeName: "English", approxSizeMB: 4.1 },
  { code: "hin", name: "Hindi", nativeName: "हिन्दी", approxSizeMB: 2.3 },
  { code: "tel", name: "Telugu", nativeName: "తెలుగు", approxSizeMB: 2.8 },
  { code: "tam", name: "Tamil", nativeName: "தமிழ்", approxSizeMB: 2.6 },
  { code: "kan", name: "Kannada", nativeName: "ಕನ್ನಡ", approxSizeMB: 3.1 },
  { code: "mal", name: "Malayalam", nativeName: "മലയാളം", approxSizeMB: 3.4 },
  { code: "spa", name: "Spanish", nativeName: "Español", approxSizeMB: 2.2 },
  { code: "fra", name: "French", nativeName: "Français", approxSizeMB: 2.1 },
  { code: "deu", name: "German", nativeName: "Deutsch", approxSizeMB: 2.5 },
  { code: "ara", name: "Arabic", nativeName: "العربية", approxSizeMB: 2.4 },
  { code: "jpn", name: "Japanese", nativeName: "日本語", approxSizeMB: 3.9 },
  { code: "chi_sim", name: "Chinese (Simplified)", nativeName: "简体中文", approxSizeMB: 4.3 },
];

const DB_NAME = "localdoc-offline-db";
const DB_VERSION = 1;
const STORE_LANGS = "ocr_languages";
const TESSDATA_CDN_BASE = "https://tessdata.projectnaptha.com/4.0.0";

export const PACK_CACHE_NAME = "localdoc-packs-v1";

export const OFFLINE_ENGINE_BUNDLES: Array<{
  id: string;
  name: string;
  description: string;
  urls: string[];
}> = [
  {
    id: "core-pdf",
    name: "Core PDF Engine (PDF.js + Standard Fonts)",
    description: "Required for PDF viewing, thumbnails, text extraction, and PDF-to-image tools.",
    urls: [
      "/workers/pdf.worker.min.mjs",
      "/standard_fonts/LiberationSans-Regular.ttf",
      "/standard_fonts/FoxitSerif.pfb",
      "/standard_fonts/FoxitFixed.pfb",
    ],
  },
  {
    id: "ocr-runtime",
    name: "Tesseract OCR WebAssembly Runtime",
    description: "Worker and WASM runtime required for offline OCR alongside cached language packs.",
    urls: [
      "/ocr/worker.min.js",
      "/ocr/core/tesseract-core-relaxedsimd-lstm.wasm.js",
      "/ocr/core/tesseract-core-relaxedsimd-lstm.wasm",
      "/ocr/core/tesseract-core-relaxedsimd-lstm.js",
      "/ocr/core/tesseract-core-simd-lstm.wasm.js",
      "/ocr/core/tesseract-core-simd-lstm.wasm",
      "/ocr/core/tesseract-core-simd-lstm.js",
      "/ocr/core/tesseract-core-lstm.wasm.js",
      "/ocr/core/tesseract-core-lstm.wasm",
      "/ocr/core/tesseract-core-lstm.js",
    ],
  },
  {
    id: "qpdf-wasm",
    name: "QPDF WebAssembly Module",
    description: "Optional local WASM binary for advanced PDF inspection and structure tooling.",
    urls: ["/wasm/qpdf.wasm"],
  },
];

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is unavailable in this environment."));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_LANGS)) {
        db.createObjectStore(STORE_LANGS, { keyPath: "code" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export interface StoredLangRecord {
  code: string;
  bytes: Uint8Array;
  cachedAt: string;
  sizeBytes: number;
}

export async function getCachedOcrLanguage(
  code: string
): Promise<StoredLangRecord | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_LANGS, "readonly");
      const store = tx.objectStore(STORE_LANGS);
      const req = store.get(code);
      req.onsuccess = () => resolve((req.result as StoredLangRecord) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function listCachedOcrLanguages(): Promise<
  Array<{ code: string; cachedAt: string; sizeBytes: number }>
> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_LANGS, "readonly");
      const store = tx.objectStore(STORE_LANGS);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result as StoredLangRecord[]) || [];
        resolve(
          list.map((r) => ({
            code: r.code,
            cachedAt: r.cachedAt,
            sizeBytes: r.sizeBytes,
          }))
        );
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

async function gunzipBytes(gzBytes: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") return gzBytes;
  const isGzip = gzBytes[0] === 0x1f && gzBytes[1] === 0x8b;
  if (!isGzip) return gzBytes;
  const copy = new Uint8Array(gzBytes.byteLength);
  copy.set(gzBytes);
  const ds = new DecompressionStream("gzip");
  const stream = new Blob([copy]).stream().pipeThrough(ds);
  const ab = await new Response(stream).arrayBuffer();
  return new Uint8Array(ab);
}

async function writeToTesseractIdbCache(
  code: string,
  gzBytes: Uint8Array
): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  try {
    const raw = await gunzipBytes(gzBytes);
    await new Promise<void>((resolve) => {
      const req = indexedDB.open("keyval-store", 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains("keyval")) {
          req.result.createObjectStore("keyval");
        }
      };
      req.onsuccess = () => {
        try {
          const db = req.result;
          const tx = db.transaction("keyval", "readwrite");
          tx.objectStore("keyval").put(raw, `./${code}.traineddata`);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      };
      req.onerror = () => resolve();
    });
  } catch {
    // Non-fatal if DecompressionStream unavailable
  }
}

export async function downloadAndCacheOcrLanguage(
  code: string
): Promise<StoredLangRecord> {
  const existing = await getCachedOcrLanguage(code);
  if (existing) {
    await writeToTesseractIdbCache(code, existing.bytes);
    return existing;
  }

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    throw new Error(
      `OCR language pack "${code}" is not cached for offline use. Connect to the internet and download it in the Offline Resource Manager.`
    );
  }

  const url = `${TESSDATA_CDN_BASE}/${encodeURIComponent(code)}.traineddata.gz`;
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(
      `Failed to download OCR language pack "${code}" (HTTP ${resp.status}).`
    );
  }
  const buf = await resp.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const record: StoredLangRecord = {
    code,
    bytes,
    cachedAt: new Date().toISOString(),
    sizeBytes: bytes.byteLength,
  };

  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_LANGS, "readwrite");
    const store = tx.objectStore(STORE_LANGS);
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });

  await writeToTesseractIdbCache(code, bytes);

  return record;
}

export async function deleteCachedOcrLanguage(code: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_LANGS, "readwrite");
    const req = tx.objectStore(STORE_LANGS).delete(code);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
  if (typeof indexedDB !== "undefined") {
    await new Promise<void>((resolve) => {
      const req = indexedDB.open("keyval-store", 1);
      req.onsuccess = () => {
        try {
          const kvDb = req.result;
          if (!kvDb.objectStoreNames.contains("keyval")) {
            resolve();
            return;
          }
          const tx = kvDb.transaction("keyval", "readwrite");
          tx.objectStore("keyval").delete(`./${code}.traineddata`);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      };
      req.onerror = () => resolve();
    });
  }
}

export async function cacheEngineBundle(urls: string[]): Promise<number> {
  if (typeof caches === "undefined") {
    throw new Error("Cache Storage API is unavailable in this browser.");
  }
  const cache = await caches.open(PACK_CACHE_NAME);
  let cachedCount = 0;
  for (const url of urls) {
    const resp = await fetch(url);
    if (!resp.ok) {
      throw new Error(`Failed to cache offline asset "${url}" (HTTP ${resp.status}).`);
    }
    await cache.put(url, resp);
    cachedCount++;
  }
  return cachedCount;
}

export async function isEngineBundleCached(urls: string[]): Promise<boolean> {
  if (typeof caches === "undefined") return false;
  const cache = await caches.open(PACK_CACHE_NAME);
  for (const url of urls) {
    const match = await cache.match(url);
    if (!match) return false;
  }
  return true;
}

export async function clearAllOfflinePackCaches(): Promise<void> {
  if (typeof caches !== "undefined") {
    await caches.delete(PACK_CACHE_NAME);
  }
  const cachedLangs = await listCachedOcrLanguages();
  for (const l of cachedLangs) {
    await deleteCachedOcrLanguage(l.code);
  }
}
