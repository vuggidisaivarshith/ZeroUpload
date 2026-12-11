# Production Deployment Report — ZeroUpload

## 1. Pre-Deployment Verification Summary

| Check | Command | Outcome | Scope |
| :--- | :--- | :--- | :--- |
| Placeholder Removal | `Select-String "example\.com"` | **PASSED** | Removed `example.com` from `src/config/site.ts` and `.env.example`; safe `localhost:3000` fallback only |
| TypeScript Strict Check | `npm.cmd run typecheck` | **PASSED (0 errors)** | Full `src/` and `e2e/` |
| ESLint Check | `npm.cmd run lint` | **PASSED (0 errors)** | 1 non-blocking unused `eslint-disable` warning in `src/engines/pdf/pdf-layout-analyzer.ts` |
| Unit & Fidelity Tests | `npm.cmd test` | **PASSED (6 files, 27 tests)** | Phases 2–6 engines + `complex-conversions.test.ts` |
| Production Build | `npm.cmd run build` | **PASSED (86/86 pages)** | Homepage, `/tools`, 61 tool pages, 8 blog articles, legal pages, `manifest.webmanifest`, `sitemap.xml`, `robots.txt` |
| Deployment Audit E2E | `npx.cmd playwright test e2e/deployment-audit.spec.ts` | **PASSED (3/3 tests)** | 8 blog pages (canonical + meta + JSON-LD), security headers, `/sw.js` `no-store` cache headers, AdSense disabled when unconfigured, 15-page mobile (`390×844`) PDF merge |

## 2. Environment Variable Configuration

Set the following variables in your hosting provider (e.g., Vercel Project Settings → Environment Variables) for **Production**:

```bash
NEXT_PUBLIC_BRAND_NAME=ZeroUpload
NEXT_PUBLIC_SITE_URL=https://<YOUR_PRODUCTION_DOMAIN>
NEXT_PUBLIC_TAGLINE=Every Document Tool. One Place.
NEXT_PUBLIC_CONTACT_EMAIL=<YOUR_SUPPORT_EMAIL>

# Google AdSense (keep disabled until publisher & slot IDs are approved)
NEXT_PUBLIC_ADSENSE_ENABLED=false
NEXT_PUBLIC_ADSENSE_CLIENT_ID=
NEXT_PUBLIC_ADSENSE_SLOT_HOME_TOP=
NEXT_PUBLIC_ADSENSE_SLOT_HOME_MID=
NEXT_PUBLIC_ADSENSE_SLOT_TOOL_TOP=
NEXT_PUBLIC_ADSENSE_SLOT_TOOL_BOTTOM=
NEXT_PUBLIC_ADSENSE_SLOT_BLOG=
NEXT_PUBLIC_ADSENSE_SLOT_FOOTER=

NEXT_PUBLIC_ANALYTICS_ENABLED=false
```

## 3. Hosting & DNS Instructions (Vercel / Equivalent HTTPS Host)

1. **Connect Repository**: Import `https://github.com/vuggidisaivarshith/ZeroUpload` into Vercel (Framework Preset: **Next.js**, Build Command: `npm run build`, Output: `.next`). No database or backend storage is required.
2. **Configure Environment Variables**: Add `NEXT_PUBLIC_SITE_URL` (e.g. `https://yourdomain.tld` with no trailing slash) and `NEXT_PUBLIC_CONTACT_EMAIL`, then trigger a production deployment so `sitemap.xml`, `robots.txt`, canonical URLs, and Open Graph tags bake in your production origin.
3. **Configure Custom Domain & DNS**:
   - **Apex domain (`yourdomain.tld`)**: Add an `A` record pointing to your host's edge IP (for Vercel: `76.76.21.21`).
   - **`www` subdomain (`www.yourdomain.tld`)**: Add a `CNAME` record pointing to your host's edge target (for Vercel: `cname.vercel-dns.com`).
   - Enable automatic **HTTPS / TLS** (required for Service Worker `/sw.js`, Web Crypto, Camera API, and PWA installation).

## 4. Actions Requiring Your Approval or External Account Access

1. **Custom Domain & DNS Access**: Purchasing/pointing your production domain's DNS records.
2. **Hosting Account Deployment**: Connecting your GitHub repository to Vercel (or your chosen host) and setting `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_CONTACT_EMAIL`.
3. **Google Search Console**: Verifying domain ownership and submitting `https://<YOUR_PRODUCTION_DOMAIN>/sitemap.xml`.
4. **Google AdSense**: Applying for/approving your site in Google AdSense, adding `public/ads.txt` if required, setting `NEXT_PUBLIC_ADSENSE_ENABLED=true`, and populating `NEXT_PUBLIC_ADSENSE_CLIENT_ID` + `NEXT_PUBLIC_ADSENSE_SLOT_*`.
