import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { OfflineResourceManagerClient } from "@/components/offline/OfflineResourceManagerClient";

export const metadata: Metadata = {
  title: "Offline Resource Manager",
  description: `Download and manage offline processing engines and OCR language packs for ${siteConfig.brandName}.`,
  alternates: { canonical: "/offline-manager" },
};

export default function OfflineManagerPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Offline Resource Manager" },
        ]}
      />
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900">
          Offline Resource Manager
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Selectively cache processing engines, WebAssembly runtimes, and Tesseract OCR language packs for verified airplane-mode document processing.
        </p>
      </div>

      <OfflineResourceManagerClient />
    </div>
  );
}
