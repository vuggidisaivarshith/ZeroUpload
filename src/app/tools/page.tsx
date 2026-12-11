import type { Metadata } from "next";
import { Suspense } from "react";
import { siteConfig } from "@/config/site";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { ToolsPageClientWrapper } from "@/components/common/ToolsPageClientWrapper";

export const metadata: Metadata = {
  title: "All Document & PDF Tools",
  description: `Browse every offline-capable PDF, Word, Excel, PowerPoint, image, OCR, and security tool on ${siteConfig.brandName}.`,
  alternates: {
    canonical: "/tools",
  },
};

export default function ToolsDirectoryPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "All Tools" },
        ]}
      />
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
          All Document Tools
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Every tool executes locally inside your browser. Filter by workflow category or search by file extension.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-sm text-slate-600">
            Loading tools directory...
          </div>
        }
      >
        <ToolsPageClientWrapper />
      </Suspense>
    </div>
  );
}
