import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `Read the ${siteConfig.brandName} Privacy Policy. ${siteConfig.privacyStatement}`,
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: "Privacy Policy" }]}
      />
      <h1 className="text-3xl font-extrabold text-slate-900">Privacy Policy</h1>
      <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">
        {siteConfig.privacyStatement}
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
        <section>
          <h2 className="text-lg font-bold text-slate-900">
            1. Zero Document Uploads
          </h2>
          <p className="mt-2">
            {siteConfig.brandName} does not operate a backend document conversion server. When you select or drag a PDF, Word, Excel, PowerPoint, or image file into any tool, it is read locally via the browser File API into volatile memory on your device.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900">
            2. Local Browser Storage &amp; Offline Caching
          </h2>
          <p className="mt-2">
            When you install the Progressive Web App or download OCR language packs in the Offline Resource Manager, static application bundles and public language models are stored locally in your browser&apos;s Cache Storage or IndexedDB. You can clear them anytime from the Offline Manager or browser settings.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900">
            3. Passwords &amp; Sensitive Content
          </h2>
          <p className="mt-2">
            Passwords entered for PDF encryption or unlocking are used strictly in local memory during that operation and are never logged, stored, or transmitted over the network.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900">
            4. Advertising &amp; Consent
          </h2>
          <p className="mt-2">
            To keep tools free without subscriptions, {siteConfig.brandName} may display Google AdSense advertisements when enabled and online. Ad scripts never receive your document names, contents, or extracted text. You can choose non-personalized ads via the consent banner.
          </p>
        </section>
      </div>
    </div>
  );
}
