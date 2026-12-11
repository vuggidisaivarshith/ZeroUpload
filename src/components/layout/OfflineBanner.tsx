"use client";

import Link from "next/link";
import { useOffline } from "next/offline";
import { WifiOff, CheckCircle2 } from "lucide-react";
import { useIsOnline } from "@/hooks/useBrowserStatus";

export function OfflineBanner() {
  const nextOffline = useOffline();
  const isOnline = useIsOnline();

  const isOffline = nextOffline || !isOnline;

  if (!isOffline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-950"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-medium">
          <WifiOff className="h-4 w-4 text-amber-700" aria-hidden="true" />
          <span>
            Offline mode active — local PDF, Office, and image tools continue running on your device.
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Zero uploads required
          </span>
          <Link
            href="/offline-manager"
            className="font-semibold text-amber-900 underline hover:text-red-700"
          >
            Offline Manager
          </Link>
        </div>
      </div>
    </div>
  );
}
