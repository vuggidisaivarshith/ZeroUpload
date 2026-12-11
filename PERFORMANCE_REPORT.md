# ZeroUpload — Performance & Responsive Report

## 1. Google Lighthouse Audit (`http://localhost:3000`)
- **Performance:** `95 / 100`
- **Accessibility:** `100 / 100`
- **Best Practices:** `100 / 100`
- **SEO:** `100 / 100`
- **First Contentful Paint (FCP):** `0.9 s`
- **Largest Contentful Paint (LCP):** `0.9 s`
- **Total Blocking Time (TBT):** `260 ms`
- **Cumulative Layout Shift (CLS):** `0`

## 2. Responsive Viewport Verification (`e2e/qa-viewports.spec.ts`)
Tested on `/` and `/merge-pdf` with zero horizontal overflow (`scrollWidth <= innerWidth`):
- `360x800` (Small Mobile): **PASS** (`qa-screenshots/home-360x800.png`, `qa-screenshots/merge-pdf-360x800.png`)
- `390x844` (Mobile): **PASS** (`qa-screenshots/home-390x844.png`, `qa-screenshots/merge-pdf-390x844.png`)
- `768x1024` (Tablet): **PASS** (`qa-screenshots/home-768x1024.png`, `qa-screenshots/merge-pdf-768x1024.png`)
- `1366x768` (Laptop): **PASS** (`qa-screenshots/home-1366x768.png`, `qa-screenshots/merge-pdf-1366x768.png`)
- `1920x1080` (Desktop): **PASS** (`qa-screenshots/home-1920x1080.png`, `qa-screenshots/merge-pdf-1920x1080.png`)
