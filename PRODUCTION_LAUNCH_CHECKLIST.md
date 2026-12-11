# ZeroUpload — Production Launch Checklist

- [x] `NEXT_PUBLIC_BRAND_NAME=ZeroUpload` configured
- [x] `NEXT_PUBLIC_SITE_URL=https://zero-upload-mocha.vercel.app` configured
- [x] `NEXT_PUBLIC_CONTACT_EMAIL=saivarshith@googlegroups.com` configured
- [x] `NEXT_PUBLIC_ADSENSE_ENABLED=false` (disabled until publisher ID & AdSense approval)
- [x] `tsc --noEmit` & `eslint` passing with 0 errors
- [x] All 27 Vitest engine tests passing
- [x] All 17 Playwright E2E tests + 5-viewport responsive suite passing
- [x] Lighthouse scores: Performance 95, Accessibility 100, Best Practices 100, SEO 100
- [x] `sitemap.xml`, `robots.txt`, canonical URLs, and JSON-LD verified
- [ ] **Pending User Action:** Approve merge of `qa/production-audit` to `main` and deploy to Vercel
- [ ] **Pending User Action:** Connect Google Search Console & submit `https://zero-upload-mocha.vercel.app/sitemap.xml`
- [ ] **Pending User Action:** Enable `NEXT_PUBLIC_ADSENSE_ENABLED=true` and add `NEXT_PUBLIC_ADSENSE_CLIENT_ID` after AdSense approval
