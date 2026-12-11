# ZeroUpload — Privacy & Security Report

## 1. Zero-Upload Verification
- During Playwright E2E processing (`e2e/app.spec.ts`, `e2e/offline.spec.ts`), all network requests are monitored.
- **Result:** **PASS** — Zero document bytes, filenames, or passwords are transmitted to any external server or API.

## 2. Security Headers & CSP
Verified in `next.config.ts` and `e2e/deployment-audit.spec.ts`:
- `Content-Security-Policy` enforced
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options` / `frame-ancestors` configured
- `Referrer-Policy` configured
- `/sw.js` served with `Cache-Control: no-store`

## 3. Input Validation & Sanitization
- File signature / MIME validation implemented before engine dispatch.
- ZIP archive limits (entry count & uncompressed size checks) implemented in `src/utils/security.ts`.
- HTML/SVG sanitization strips `<script>`, inline event handlers (`onerror`, `onload`), and `javascript:` URIs before PDF rendering.
- Passwords are never logged or transmitted externally.
