export interface SiteConfig {
  brandName: string;
  domain: string;
  siteUrl: string;
  tagline: string;
  contactEmail: string;
  privacyStatement: string;
  adsense: {
    enabled: boolean;
    clientId: string;
    slots: {
      homeTop: string;
      homeMid: string;
      toolTop: string;
      toolBottom: string;
      blog: string;
      footer: string;
    };
  };
  analyticsEnabled: boolean;
}

const rawSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://zero-upload-mocha.vercel.app";
const normalizedSiteUrl = rawSiteUrl.replace(/\/+$/, "");

let parsedDomain = "zero-upload-mocha.vercel.app";
try {
  parsedDomain = new URL(normalizedSiteUrl).host;
} catch {
  parsedDomain = "zero-upload-mocha.vercel.app";
}

export const siteConfig: SiteConfig = {
  brandName: process.env.NEXT_PUBLIC_BRAND_NAME?.trim() || "ZeroUpload",
  domain: parsedDomain,
  siteUrl: normalizedSiteUrl,
  tagline:
    process.env.NEXT_PUBLIC_TAGLINE?.trim() ||
    "Every Document Tool. One Place.",
  contactEmail:
    process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "saivarshith@googlegroups.com",
  privacyStatement:
    "Your files stay on your device. We do not upload your documents to our servers.",
  adsense: {
    enabled: process.env.NEXT_PUBLIC_ADSENSE_ENABLED === "true",
    clientId: process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim() || "",
    slots: {
      homeTop: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME_TOP?.trim() || "",
      homeMid: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME_MID?.trim() || "",
      toolTop: process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOOL_TOP?.trim() || "",
      toolBottom:
        process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOOL_BOTTOM?.trim() || "",
      blog: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG?.trim() || "",
      footer: process.env.NEXT_PUBLIC_ADSENSE_SLOT_FOOTER?.trim() || "",
    },
  },
  analyticsEnabled: process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === "true",
};
