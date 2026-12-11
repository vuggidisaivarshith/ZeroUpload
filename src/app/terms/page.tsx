import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: `Terms of use for ${siteConfig.brandName}.`,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: "Terms & Conditions" }]}
      />
      <h1 className="text-3xl font-extrabold text-slate-900">
        Terms &amp; Conditions
      </h1>
      <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
        <p>
          By using {siteConfig.brandName} ({siteConfig.domain}), you agree to process only documents you have the legal right to modify, convert, or decrypt.
        </p>
        <section>
          <h2 className="text-lg font-bold text-slate-900">
            1. Local Processing Responsibility
          </h2>
          <p className="mt-1">
            All conversions execute locally in your browser. Always inspect converted outputs before deleting original files or submitting documents for legal, financial, or archival compliance.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-slate-900">
            2. Authorized Encryption Use
          </h2>
          <p className="mt-1">
            Security tools are strictly for protecting your own files or unlocking documents for which you possess the authorized password. Unauthorized decryption or DRM circumvention is prohibited.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-slate-900">
            3. Warranty Disclaimer
          </h2>
          <p className="mt-1">
            Tools are provided &ldquo;as is&rdquo; without warranties of uninterrupted availability or pixel-identical rendering across proprietary third-party document formats.
          </p>
        </section>
      </div>
    </div>
  );
}
