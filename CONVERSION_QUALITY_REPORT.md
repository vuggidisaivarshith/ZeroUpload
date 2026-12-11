# ZeroUpload — Conversion Quality Report

## 1. Verified Conversion Capabilities
- **PDF Manipulation (Merge, Split, Rotate, Crop, Watermark, Page Numbers, Redact):** Preserves page dimensions, vector content, and PDF structure. Redaction permanently strips underlying text/objects rather than overlaying black boxes (`e2e/app.spec.ts`).
- **Excel (`XLSX`) -> PDF (`complex-conversions.test.ts`):** Handles cached formulas, uncached formulas (no `[object Object]` leakage), error cells, and landscape page dimensions.
- **PowerPoint (`PPTX`) -> PDF (`complex-conversions.test.ts`):** Preserves 16:9 slide dimensions and slide text.
- **PDF -> DOCX / XLSX / PPTX / HTML / MD / CSV / PDF/A (`phase4-office.test.ts`, `complex-conversions.test.ts`):** Extracts text, tables, and page dimensions into valid, editable OpenXML/text outputs.

## 2. Honest Conversion Limitations (Client-Side Architecture)
Because ZeroUpload runs 100% locally in the browser without server-side LibreOffice/headless-office binaries:
1. **Complex Office Layouts:** Embedded Excel charts, SmartArt, complex Word multi-column floating frames, and PowerPoint animations/transitions cannot be pixel-matched in pure JS.
2. **Non-Latin / Complex Scripts (Telugu, Hindi) in PDF Generation:** Standard PDF Type1 fonts (`StandardFonts.Helvetica`) only cover WinAnsi/Latin-1; full Telugu/Hindi glyph shaping in generated PDFs requires embedded Unicode TTF fonts or rasterized Canvas rendering.
3. **PDF -> Office:** Reconstructs editable text/tables from PDF coordinates, which is approximate for heavily stylized brochures or scanned PDFs (for scanned PDFs, users are directed to OCR).
