"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  HardDrive,
  RefreshCw,
  Trash2,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  OFFLINE_ENGINE_BUNDLES,
  PACK_CACHE_NAME,
  SUPPORTED_OCR_LANGUAGES,
  cacheEngineBundle,
  clearAllOfflinePackCaches,
  deleteCachedOcrLanguage,
  downloadAndCacheOcrLanguage,
  isEngineBundleCached,
  listCachedOcrLanguages,
} from "@/lib/offline-db";
import { formatBytes } from "@/lib/format";
import { useIsOnline } from "@/hooks/useBrowserStatus";
import { preloadCoreOfflineEngines } from "@/engines/bootstrap";

const CORE_OFFLINE_ROUTES = [
  "/",
  "/tools",
  "/merge-pdf",
  "/split-pdf",
  "/compress-pdf",
  "/rotate-pdf",
  "/extract-pages",
  "/add-watermark",
  "/jpg-to-pdf",
  "/pdf-to-jpg",
  "/pdf-to-png",
  "/pdf-to-txt",
  "/pdf-to-word",
  "/word-to-pdf",
  "/txt-to-pdf",
  "/ocr-pdf",
  "/image-to-text",
  "/extract-text",
  "/protect-pdf",
  "/unlock-pdf",
  "/remove-metadata",
  "/redact-pdf",
  "/edit-pdf",
  "/summarize-pdf",
];

export function OfflineResourceManagerClient() {
  const isOnline = useIsOnline();
  const [swActive, setSwActive] = useState(false);
  const [bundleStatus, setBundleStatus] = useState<Record<string, boolean>>({});
  const [cachedLangs, setCachedLangs] = useState<
    Record<string, { sizeBytes: number; cachedAt: string }>
  >({});
  const [storageInfo, setStorageInfo] = useState<{
    usage?: number;
    quota?: number;
  }>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refreshStatus = useCallback(async () => {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      setSwActive(Boolean(reg?.active));
    }

    const nextBundles: Record<string, boolean> = {};
    for (const b of OFFLINE_ENGINE_BUNDLES) {
      nextBundles[b.id] = await isEngineBundleCached(b.urls);
    }
    setBundleStatus(nextBundles);

    const langs = await listCachedOcrLanguages();
    const langMap: Record<string, { sizeBytes: number; cachedAt: string }> = {};
    for (const l of langs) {
      langMap[l.code] = { sizeBytes: l.sizeBytes, cachedAt: l.cachedAt };
    }
    setCachedLangs(langMap);

    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      setStorageInfo({ usage: est.usage, quota: est.quota });
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!active) return;
      await refreshStatus();
    }
    void init();
    return () => {
      active = false;
    };
  }, [refreshStatus]);

  const handleCacheBundle = async (id: string, urls: string[]) => {
    setBusyKey(id);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const count = await cacheEngineBundle(urls);
      setStatusMessage(`Cached ${count} asset(s) for offline execution.`);
      await refreshStatus();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to cache engine bundle."
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handlePrepareCoreSuite = async () => {
    setBusyKey("core-suite");
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      let cached = 0;
      if (typeof caches !== "undefined") {
        const cache = await caches.open(PACK_CACHE_NAME);
        const seenAssets = new Set<string>();

        const cacheStaticAsset = async (assetUrl: string): Promise<string | null> => {
          if (seenAssets.has(assetUrl)) return null;
          seenAssets.add(assetUrl);
          const existing = await caches.match(assetUrl);
          if (existing) {
            return assetUrl.endsWith(".js") ? await existing.text() : null;
          }
          const resp = await fetch(assetUrl);
          if (!resp.ok) return null;
          await cache.put(assetUrl, resp.clone());
          cached++;
          return assetUrl.endsWith(".js") ? await resp.text() : null;
        };

        for (const route of CORE_OFFLINE_ROUTES) {
          const resp = await fetch(route);
          if (resp.ok) {
            const html = await resp.clone().text();
            await cache.put(route, resp);
            cached++;

            const staticMatches =
              html.match(/\/_next\/static\/[^"'\s<>\\]+/g) ?? [];
            for (const assetUrl of staticMatches) {
              const jsText = await cacheStaticAsset(assetUrl);
              if (jsText && jsText.includes("static/chunks/")) {
                const dynMatches =
                  jsText.match(/static\/chunks\/[a-zA-Z0-9_.-]+\.js/g) ?? [];
                for (const rel of dynMatches) {
                  await cacheStaticAsset(`/_next/${rel}`);
                }
              }
            }
          }
        }
      }
      for (const b of OFFLINE_ENGINE_BUNDLES) {
        cached += await cacheEngineBundle(b.urls);
      }
      await preloadCoreOfflineEngines();
      setStatusMessage(
        `Prepared ${cached} core offline routes & processing runtime files for airplane-mode use.`
      );
      await refreshStatus();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to prepare offline suite."
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleDownloadLang = async (code: string) => {
    setBusyKey(`lang-${code}`);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const rec = await downloadAndCacheOcrLanguage(code);
      setStatusMessage(
        `Cached OCR pack "${code}" (${formatBytes(rec.sizeBytes)}) in IndexedDB.`
      );
      await refreshStatus();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : `Failed to download ${code}.`
      );
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Status Banner */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
            {isOnline ? (
              <Wifi className="h-4 w-4 text-emerald-600" />
            ) : (
              <WifiOff className="h-4 w-4 text-amber-600" />
            )}
            Network State
          </div>
          <p className="mt-1.5 text-lg font-bold text-slate-900">
            {isOnline ? "Online" : "Offline (Airplane Mode)"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Service Worker
          </div>
          <p className="mt-1.5 text-lg font-bold text-slate-900">
            {swActive ? "Active & Caching" : "Production Build Ready"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
            <HardDrive className="h-4 w-4 text-red-600" />
            Browser Storage
          </div>
          <p className="mt-1.5 text-lg font-bold text-slate-900">
            {storageInfo.usage !== undefined
              ? `${formatBytes(storageInfo.usage)} used`
              : "Available"}
          </p>
          {storageInfo.quota !== undefined && (
            <p className="text-xs text-slate-500">
              Quota: {formatBytes(storageInfo.quota)}
            </p>
          )}
        </div>
      </div>

      {/* Quick Precache Action */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Prepare Core Offline Document Suite
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Caches core PDF routes (Merge, Split, Compress, Rotate, Watermark, PDF↔Images, Edit, Protect, OCR) and WASM runtimes locally.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!isOnline || busyKey !== null}
            onClick={handlePrepareCoreSuite}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-red-700 disabled:bg-slate-300"
          >
            <Download className="h-4 w-4" />
            {busyKey === "core-suite"
              ? "Caching Core Suite..."
              : "Cache Core Offline Suite"}
          </button>
          <button
            type="button"
            disabled={busyKey !== null}
            onClick={async () => {
              setBusyKey("clear-all");
              await clearAllOfflinePackCaches();
              setStatusMessage("Cleared all optional offline packs.");
              await refreshStatus();
              setBusyKey(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear Packs
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
          {errorMessage}
        </div>
      )}

      {/* Engine Bundles */}
      <section>
        <h2 className="mb-3 text-lg font-bold text-slate-900">
          Processing Engine Bundles
        </h2>
        <div className="space-y-3">
          {OFFLINE_ENGINE_BUNDLES.map((bundle) => {
            const cached = bundleStatus[bundle.id] ?? false;
            return (
              <div
                key={bundle.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {bundle.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {bundle.description}
                  </p>
                </div>
                {cached ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Cached Offline
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!isOnline || busyKey !== null}
                    onClick={() => handleCacheBundle(bundle.id, bundle.urls)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-red-400 hover:text-red-600 disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {busyKey === bundle.id ? "Caching..." : "Cache Bundle"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* OCR Language Packs */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              OCR Language Packs (Tesseract.js)
            </h2>
            <p className="text-xs text-slate-600">
              Download only the languages you need so offline OCR works without bloating device storage.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refreshStatus()}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SUPPORTED_OCR_LANGUAGES.map((lang) => {
            const cached = cachedLangs[lang.code];
            return (
              <div
                key={lang.code}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {lang.name}{" "}
                    <span className="font-normal text-slate-500">
                      ({lang.nativeName})
                    </span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {cached
                      ? `Cached (${formatBytes(cached.sizeBytes)})`
                      : `~${lang.approxSizeMB} MB download`}
                  </p>
                </div>

                {cached ? (
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={async () => {
                      await deleteCachedOcrLanguage(lang.code);
                      await refreshStatus();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-700"
                    title="Remove cached language pack"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!isOnline || busyKey !== null}
                    onClick={() => void handleDownloadLang(lang.code)}
                    className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:bg-slate-300"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {busyKey === `lang-${lang.code}` ? "..." : "Download"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
