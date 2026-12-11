"use client";

import { useState } from "react";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { setAdConsentStatus } from "@/lib/consent";
import { useAdConsent } from "@/hooks/useBrowserStatus";

export function ConsentBanner() {
  const consent = useAdConsent();
  const [dismissed, setDismissed] = useState(false);

  if (!siteConfig.adsense.enabled || consent !== "unset" || dismissed) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-label="Privacy and ad consent"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-4 shadow-lg"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-slate-600">
          Your documents are always processed locally on your device and never uploaded.
          We use advertising cookies only when enabled to keep tools free.{" "}
          <Link href="/privacy-policy" className="font-medium text-red-600 underline">
            Privacy Policy
          </Link>
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAdConsentStatus("essential-only");
              setDismissed(true);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Non-personalized
          </button>
          <button
            type="button"
            onClick={() => {
              setAdConsentStatus("accepted");
              setDismissed(true);
            }}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
