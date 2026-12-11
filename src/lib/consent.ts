export type AdConsentStatus = "unset" | "accepted" | "essential-only";

const CONSENT_STORAGE_KEY = "localdoc_ad_consent_v1";

export function getAdConsentStatus(): AdConsentStatus {
  if (typeof window === "undefined") return "unset";
  try {
    const val = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === "accepted" || val === "essential-only") return val;
  } catch {
    // Ignore storage restriction errors
  }
  return "unset";
}

export function setAdConsentStatus(status: "accepted" | "essential-only"): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, status);
    window.dispatchEvent(
      new CustomEvent("localdoc-consent-changed", { detail: status })
    );
  } catch {
    // Ignore storage restriction errors
  }
}
