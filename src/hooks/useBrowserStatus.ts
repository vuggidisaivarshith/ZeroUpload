"use client";

import { useSyncExternalStore } from "react";
import { getAdConsentStatus, type AdConsentStatus } from "@/lib/consent";

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

export function useIsOnline(): boolean {
  return useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true
  );
}

function subscribeConsent(cb: () => void) {
  window.addEventListener("localdoc-consent-changed", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("localdoc-consent-changed", cb);
    window.removeEventListener("storage", cb);
  };
}

export function useAdConsent(): AdConsentStatus {
  return useSyncExternalStore(
    subscribeConsent,
    () => getAdConsentStatus(),
    () => "unset"
  );
}

function subscribeStandalone(cb: () => void) {
  const mql = window.matchMedia("(display-mode: standalone)");
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}

export function useIsStandalone(): boolean {
  return useSyncExternalStore(
    subscribeStandalone,
    () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      Boolean((window.navigator as any).standalone),
    () => true
  );
}
