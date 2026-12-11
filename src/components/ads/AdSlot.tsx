"use client";

import { useEffect, useRef, useState } from "react";
import { siteConfig } from "@/config/site";
import { useAdConsent, useIsOnline } from "@/hooks/useBrowserStatus";

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

export interface AdSlotProps {
  slotKey: keyof typeof siteConfig.adsense.slots;
  label?: string;
  minHeightPx?: number;
  className?: string;
}

/**
 * Responsive Google AdSense wrapper.
 * - Reserves layout dimensions to prevent CLS.
 * - Automatically suppresses requests when offline or when AdSense is disabled.
 * - Never receives document filenames or file contents.
 */
export function AdSlot({
  slotKey,
  label = "Advertisement",
  minHeightPx = 90,
  className = "",
}: AdSlotProps) {
  const isOnline = useIsOnline();
  const consent = useAdConsent();
  const [visible, setVisible] = useState(
    () => typeof IntersectionObserver === "undefined"
  );
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pushedRef = useRef(false);

  const slotId = siteConfig.adsense.slots[slotKey];
  const isEnabled =
    siteConfig.adsense.enabled &&
    Boolean(siteConfig.adsense.clientId) &&
    Boolean(slotId);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !isEnabled || !isOnline || visible) return;
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isEnabled, isOnline, visible]);

  useEffect(() => {
    if (!isEnabled || !isOnline || !visible || pushedRef.current) return;
    if (consent === "unset") return;
    try {
      pushedRef.current = true;
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ignore ad blocker or initialization errors
    }
  }, [isEnabled, isOnline, visible, consent]);

  if (!isOnline || !isEnabled) {
    return null;
  }

  return (
    <aside
      ref={containerRef}
      aria-label={label}
      className={`my-6 flex w-full flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 ${className}`}
      style={{ minHeight: `${minHeightPx}px` }}
    >
      <span className="mb-1 text-[10px] font-medium uppercase tracking-wider text-slate-400">
        {label}
      </span>
      <ins
        className="adsbygoogle block w-full"
        style={{
          display: "block",
          minHeight: `${Math.max(50, minHeightPx - 28)}px`,
        }}
        data-ad-client={siteConfig.adsense.clientId}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
        data-npa={consent === "essential-only" ? "1" : "0"}
      />
    </aside>
  );
}
