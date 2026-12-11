"use client";

import Script from "next/script";
import { siteConfig } from "@/config/site";

export function AdSenseScript() {
  if (!siteConfig.adsense.enabled || !siteConfig.adsense.clientId) {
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
