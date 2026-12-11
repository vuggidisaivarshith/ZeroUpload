# Offline-First Document Conversion Platform

A privacy-first, client-side document utility platform inspired by modern PDF productivity suites — engineered so **all document processing happens locally on the user's device**.

> **"Your files stay on your device. We do not upload your documents to our servers."**

## Key Features

- **61 Modular Document Tools** across PDF organization, compression, PDF↔Word/Excel/PowerPoint/Images/HTML/RTF/Markdown/CSV/EPUB/TIFF/SVG/TXT, interactive PDF editing, AcroForm filling/creation, permanent pixel-destructive redaction, AES-256 PDF encryption, metadata auditing/removal, batch ZIP processing, camera PDF scanning, and multi-language OCR (`eng`, `hin`, `tel`, `tam`, `kan`, `mal`, and more).
- **100% Client-Side Processing**: Zero backend document uploads, no cloud file storage, and no user registration required.
- **Offline-First PWA**: Installable Web App (`manifest.webmanifest`), Service Worker (`/sw.js`), and an interactive **Offline Resource Manager** (`/offline-manager`) to selectively cache processing bundles and OCR language packs in IndexedDB / Cache Storage.
- **Configurable Branding & Google AdSense**: Controlled via environment variables (`.env.example`), with CLS-safe ad containers, user consent handling, and automatic suppression when offline.
- **Technical SEO**: Dedicated tool pages (`/[toolSlug]`), XML sitemap (`/sitemap.xml`), `robots.txt`, Schema.org JSON-LD (`WebApplication`, `BreadcrumbList`, `Organization`, `Article`), and 8 original educational guides (`/blog`).

## Documentation

- [Technical Architecture](TECHNICAL_ARCHITECTURE.md)
- [Feature Status & Capability Matrix](FEATURE_STATUS.md)
- [Library License Inventory](LICENSES.md)
- [Testing & Verification Report](TESTING_REPORT.md)

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env.local` and customize your brand identity and optional Google AdSense IDs:

```bash
cp .env.example .env.local
```

Available variables:
- `NEXT_PUBLIC_BRAND_NAME` — Brand display name
- `NEXT_PUBLIC_SITE_URL` — Canonical production HTTPS URL
- `NEXT_PUBLIC_TAGLINE` — Hero tagline
- `NEXT_PUBLIC_CONTACT_EMAIL` — Contact address
- `NEXT_PUBLIC_ADSENSE_ENABLED` — `"true"` or `"false"`
- `NEXT_PUBLIC_ADSENSE_CLIENT_ID` & `NEXT_PUBLIC_ADSENSE_SLOT_*` — Google AdSense publisher & slot IDs

### 3. Run Development Server

```bash
npm run dev
```

### 4. Verify Build, Lint & Tests

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

## Production Deployment (Vercel / Static-Capable Host)

1. Set all `NEXT_PUBLIC_*` environment variables in your hosting project settings.
2. Deploy via `vercel` or connect your Git repository (`next build` + `next start`, zero database required).
3. Configure your custom HTTPS domain (required for Service Worker & PWA installation).
4. Submit `https://<your-domain>/sitemap.xml` to Google Search Console.
5. Configure Google AdSense publisher & slot IDs and verify `ads.txt` if required by your AdSense account.
