"use client";

import Script from "next/script";
import { siteConfig } from "@/config/site";
import { useIsOnline } from "@/hooks/useBrowserStatus";

export function AdSenseScript() {
  const isOnline = useIsOnline();
  if (!isOnline || !siteConfig.adsense.enabled || !siteConfig.adsense.clientId) {
    return null;
  }

  return (
    <Script
      id="adsense-loader"
      async
      strategy="afterInteractive"
      crossOrigin="anonymous"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        siteConfig.adsense.clientId
      )}`}
    />
  );
}
