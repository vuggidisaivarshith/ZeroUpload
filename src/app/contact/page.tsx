import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";

export const metadata: Metadata = {
  title: "Contact Us",
  description: `Contact the ${siteConfig.brandName} team for feedback, bug reports, or licensing inquiries.`,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Contact" }]} />
      <h1 className="text-3xl font-extrabold text-slate-900">Contact Us</h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-600">
        Because all document conversions run offline on your own device, we never have access to your files. For bug reports, accessibility feedback, or partnership inquiries, reach out directly:
      </p>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-800 space-y-3">
        <p>
          <strong>Platform:</strong> {siteConfig.brandName} ({siteConfig.domain})
        </p>
        <p>
          <strong>Email:</strong>{" "}
          {siteConfig.contactEmail ? (
            <a
              href={`mailto:${siteConfig.contactEmail}`}
              className="font-semibold text-red-600 underline"
            >
              {siteConfig.contactEmail}
            </a>
          ) : (
            <span className="text-slate-600">
              Configure <code>NEXT_PUBLIC_CONTACT_EMAIL</code> in your production environment.
            </span>
          )}
        </p>
        <p className="text-xs text-slate-500">
          Please do not attach confidential documents to support emails unless strictly necessary; if reporting a rendering bug, describe the file type and browser version instead.
        </p>
      </div>
    </div>
  );
}
