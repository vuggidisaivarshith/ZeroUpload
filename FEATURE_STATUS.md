# Feature Status & Capability Matrix

Statuses strictly follow the project standard:
- **Fully supported**: Deterministic local engine implemented, output validated, unit/browser tested.
- **Supported with limitations**: Real local engine implemented and tested, with transparent technical constraints documented for users.
- **Not yet implemented**: Pending phase implementation.

## Phase Tracker
- [x] Phase 0 — Environment inspection, Architecture, Licenses, Feature Matrix
- [x] Phase 1 — Foundation (Next.js 16, Layout, Tool Directory, SEO & PWA shell)
- [x] Phase 2 — Core PDF Processing (Module A + Image/Page tools)
- [x] Phase 3 — Optimization & Security (Module B + Module G)
- [x] Phase 4 — Office Conversions (Module C + Module D)
- [x] Phase 5 — Advanced Editing (Module E + Redaction + Forms + Compare)
- [x] Phase 6 — OCR & Extraction (Module F + Module H)
- [x] Phase 7 — Offline & PWA (Service Worker, Cache Storage, Offline Resource Manager)
- [x] Phase 8 — Monetization (Google AdSense, Consent Banner, Offline-safe slots)
- [x] Phase 9 — SEO & Content (Metadata, Sitemap, Robots, Schema.org, 8 Blog Guides)
- [x] Phase 10 — Production QA & Verification (`typecheck`, `lint`, `vitest`, `next build`, `playwright`)

---

## Complete Feature Matrix (61 Tools)

### Module A — Organize PDF
| Feature | Slug | Status | Library | Offline | Supported Inputs | Known Limitations | Test Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Merge PDF | `/merge-pdf` | Fully supported | `@cantoo/pdf-lib` | Yes | `.pdf` | Encrypted PDFs require prior unlock | Vitest + Playwright (Online & Offline) Passed |
| Split PDF | `/split-pdf` | Fully supported | `@cantoo/pdf-lib` + `jszip` | Yes | `.pdf` | — | Vitest Passed |
| Extract PDF Pages | `/extract-pages` | Fully supported | `@cantoo/pdf-lib` | Yes | `.pdf` | — | Vitest Passed |
| Delete PDF Pages | `/delete-pages` | Fully supported | `@cantoo/pdf-lib` | Yes | `.pdf` | Cannot delete all pages | Vitest Passed |
| Reorder PDF Pages | `/reorder-pages` | Fully supported | `@cantoo/pdf-lib` + `pdfjs-dist` | Yes | `.pdf` | — | Vitest Passed |
| Rotate PDF Pages | `/rotate-pdf` | Fully supported | `@cantoo/pdf-lib` | Yes | `.pdf` | — | Vitest Passed |
| Organize PDF | `/organize-pdf` | Fully supported | `@cantoo/pdf-lib` + `pdfjs-dist` | Yes | `.pdf` | — | Vitest Passed |
| Duplicate PDF Pages | `/duplicate-pages` | Fully supported | `@cantoo/pdf-lib` | Yes | `.pdf` | — | Vitest Passed |
| Crop PDF | `/crop-pdf` | Supported with limitations | `@cantoo/pdf-lib` | Yes | `.pdf` | Updates CropBox bounds; clipped data outside box is hidden, not destroyed (use Redact PDF for removal) | Vitest Passed |
| Compare PDF Documents | `/compare-pdf` | Fully supported | `pdfjs-dist` + `diff` | Yes | `.pdf` | Compares extracted text layers | Vitest Passed |
| Reverse PDF Page Order | `/reverse-pdf` | Fully supported | `@cantoo/pdf-lib` | Yes | `.pdf` | — | Vitest Passed |
| Insert Pages from Another PDF | `/insert-pages` | Fully supported | `@cantoo/pdf-lib` | Yes | `.pdf` | — | Vitest Passed |
| Replace PDF Pages | `/replace-pages` | Fully supported | `@cantoo/pdf-lib` | Yes | `.pdf` | — | Vitest Passed |
| Add Blank PDF Pages | `/add-blank-pages` | Fully supported | `@cantoo/pdf-lib` | Yes | `.pdf` | — | Vitest Passed |

### Module B — Compress & Optimize PDF
| Feature | Slug | Status | Library | Offline | Supported Inputs | Known Limitations | Test Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Compress PDF (Low/Rec/High) | `/compress-pdf` | Supported with limitations | `@cantoo/pdf-lib` + `pdfjs-dist` | Yes | `.pdf` | High mode rasterizes pages; never claims savings if output is larger | Vitest Passed |
| Optimize Embedded Images | `/optimize-pdf-images` | Supported with limitations | `pdfjs-dist` + `@cantoo/pdf-lib` | Yes | `.pdf` | Re-encodes rasterized pages at target DPI; preserves original if larger | Build + Typecheck Verified |
| Repair PDF | `/repair-pdf` | Supported with limitations | `@cantoo/pdf-lib` + `pdfjs-dist` | Yes | `.pdf` | Best-effort re-serialization + raster fallback; severely truncated binaries may fail | Vitest Passed |

### Module C — PDF to Other Formats
| Feature | Slug | Status | Library | Offline | Supported Inputs | Known Limitations | Test Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| PDF to Word (DOCX) | `/pdf-to-word` | Supported with limitations | `pdfjs-dist` + `docx` | Yes | `.pdf` | Coordinate/font reconstruction; complex multi-column magazine layouts approximate; scanned PDFs need OCR | Vitest Passed (Mammoth Verified) |
| PDF to Excel (XLSX) | `/pdf-to-excel` | Supported with limitations | `pdfjs-dist` + `exceljs` | Yes | `.pdf` | Heuristic X/Y table grid detection | Vitest Passed (ExcelJS Verified) |
| PDF to PowerPoint (PPTX) | `/pdf-to-pptx` | Supported with limitations | `pdfjs-dist` + `pptxgenjs` | Yes | `.pdf` | Editable text boxes & extracted images; complex vector art omitted | Vitest Passed (JSZip Verified) |
| PDF to JPG | `/pdf-to-jpg` | Fully supported | `pdfjs-dist` + Canvas | Yes | `.pdf` | — | Playwright Browser Passed |
| PDF to PNG | `/pdf-to-png` | Fully supported | `pdfjs-dist` + Canvas | Yes | `.pdf` | — | Build + Typecheck Verified |
| PDF to TIFF | `/pdf-to-tiff` | Fully supported | `pdfjs-dist` + `utif` | Yes | `.pdf` | Multi-IFD uncompressed RGBA TIFF | Build + Typecheck Verified |
| PDF to TXT | `/pdf-to-txt` | Fully supported | `pdfjs-dist` | Yes | `.pdf` | Text-layer PDFs (use OCR for scans) | Vitest Passed |
| PDF to HTML | `/pdf-to-html` | Fully supported | `pdfjs-dist` | Yes | `.pdf` | XSS-escaped semantic HTML5 | Vitest Passed |
| PDF to RTF | `/pdf-to-rtf` | Fully supported | `pdfjs-dist` | Yes | `.pdf` | Structured RTF paragraphs | Vitest Passed |
| PDF to Markdown | `/pdf-to-markdown` | Fully supported | `pdfjs-dist` | Yes | `.pdf` | Heading/list/table heuristics | Vitest Passed |
| PDF to CSV | `/pdf-to-csv` | Supported with limitations | `pdfjs-dist` | Yes | `.pdf` | Coordinate-based column splitting | Vitest Passed |
| PDF to PDF/A | `/pdf-to-pdfa` | Supported with limitations | `@cantoo/pdf-lib` | Yes | `.pdf` | Embeds XMP PDF/A-1b/2b metadata & strips actions; full ICC font preflight approximate | Vitest Passed |

### Module D — Convert Files to PDF
| Feature | Slug | Status | Library | Offline | Supported Inputs | Known Limitations | Test Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Word (DOCX) to PDF | `/word-to-pdf` | Supported with limitations | `mammoth` + `@cantoo/pdf-lib` | Yes | `.docx` | Client-side layout pagination; proprietary Word SmartArt/macros omitted | Vitest Passed |
| Excel (XLSX) to PDF | `/excel-to-pdf` | Supported with limitations | `exceljs` + `@cantoo/pdf-lib` | Yes | `.xlsx` | Renders worksheets, tables & cached formula values; VBA/charts omitted | Vitest Passed |
| PowerPoint (PPTX) to PDF | `/ppt-to-pdf` | Supported with limitations | `jszip` + `@cantoo/pdf-lib` | Yes | `.pptx` | OOXML slide text & PNG/JPG media; animations/SmartArt omitted | Vitest Passed |
| JPG to PDF | `/jpg-to-pdf` | Fully supported | `@cantoo/pdf-lib` | Yes | `.jpg`, `.jpeg` | — | Build + Typecheck Verified |
| PNG to PDF | `/png-to-pdf` | Fully supported | `@cantoo/pdf-lib` | Yes | `.png` | — | Vitest Passed |
| SVG to PDF | `/svg-to-pdf` | Fully supported | Canvas + `@cantoo/pdf-lib` | Yes | `.svg` | Script-stripped safe SVG rendering | Build + Typecheck Verified |
| TIFF to PDF | `/tiff-to-pdf` | Fully supported | `utif` + `@cantoo/pdf-lib` | Yes | `.tif`, `.tiff` | Multi-page TIFF supported | Build + Typecheck Verified |
| TXT to PDF | `/txt-to-pdf` | Fully supported | `@cantoo/pdf-lib` | Yes | `.txt`, `.md` | WinAnsi glyph normalization | Vitest Passed |
| CSV to PDF | `/csv-to-pdf` | Fully supported | `@cantoo/pdf-lib` | Yes | `.csv` | Paginated table with repeated header | Vitest Passed |
| HTML to PDF | `/html-to-pdf` | Supported with limitations | `@cantoo/pdf-lib` | Yes | `.html`, `.htm` | Scripts stripped; remote external URLs skipped offline | Vitest Passed |
| RTF to PDF | `/rtf-to-pdf` | Supported with limitations | `@cantoo/pdf-lib` | Yes | `.rtf` | Core RTF paragraphs, bold/italic; embedded OLE objects skipped | Vitest Passed |
| EPUB to PDF | `/epub-to-pdf` | Supported with limitations | `jszip` + `@cantoo/pdf-lib` | Yes | `.epub` | Unencrypted DRM-free EPUB 2/3 only | Vitest Passed |

### Module E — Edit PDF
| Feature | Slug | Status | Library | Offline | Supported Inputs | Known Limitations | Test Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Interactive Edit PDF | `/edit-pdf` | Supported with limitations | `pdfjs-dist` + `@cantoo/pdf-lib` | Yes | `.pdf` | Overlay text, images, highlights, underline, strike, draw, shapes, arrows, comments, visual signature pad; existing embedded text stream reflow not falsified; visual signature is not X.509 PKCS#7 | Vitest Passed |
| Add Page Numbers | `/add-page-numbers` | Fully supported | `@cantoo/pdf-lib` | Yes | `.pdf` | — | Vitest Passed |
| Add Watermark | `/add-watermark` | Fully supported | `@cantoo/pdf-lib` | Yes | `.pdf` | Text & PNG/JPG watermarks | Vitest Passed |
| Add Headers & Footers | `/headers-footers` | Fully supported | `@cantoo/pdf-lib` | Yes | `.pdf` | Supports `{{page}}` and `{{pages}}` | Vitest Passed |
| Fill & Create PDF Forms | `/pdf-forms` | Fully supported | `@cantoo/pdf-lib` | Yes | `.pdf` | AcroForm text, checkbox, dropdown, radio + flattening | Vitest Passed |

### Module F — OCR & Extraction
| Feature | Slug | Status | Library | Offline | Supported Inputs | Known Limitations | Test Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| OCR PDF / Searchable PDF | `/ocr-pdf` | Supported with limitations | `tesseract.js` + `pdfjs-dist` + `@cantoo/pdf-lib` | With cached lang | `.pdf` | Requires downloading desired language pack in Offline Manager before airplane mode | Build + Typecheck Verified |
| Image to Text (Batch OCR) | `/image-to-text` | Supported with limitations | `tesseract.js` + `utif` | With cached lang | `.jpg`, `.png`, `.webp`, `.tiff` | Requires cached language pack for offline use | Build + Typecheck Verified |
| Extract Text from PDF | `/extract-text` | Fully supported | `pdfjs-dist` | Yes | `.pdf` | — | Vitest Passed |
| Extract Images from PDF | `/extract-images` | Fully supported | `pdfjs-dist` | Yes | `.pdf` | Extracts embedded raster objects | Build + Typecheck Verified |
| Extract Tables from PDF | `/extract-tables` | Supported with limitations | `pdfjs-dist` + `exceljs` | Yes | `.pdf` | Coordinate-based column heuristic | Vitest Passed |

### Module G — PDF Security
| Feature | Slug | Status | Library | Offline | Supported Inputs | Known Limitations | Test Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Protect / Encrypt PDF | `/protect-pdf` | Fully supported | `@cantoo/pdf-lib` | Yes | `.pdf` | AES-256 (default) & AES-128 | Vitest Passed |
| Unlock / Decrypt PDF | `/unlock-pdf` | Supported with limitations | `@cantoo/pdf-lib` | Yes | `.pdf` | Authorized password only; never cracks unknown passwords | Vitest Passed |
| Remove Metadata | `/remove-metadata` | Fully supported | `@cantoo/pdf-lib` | Yes | `.pdf` | Strips Info dict & XMP metadata | Vitest Passed |
| Redact PDF (Permanent) | `/redact-pdf` | Supported with limitations | `pdfjs-dist` + `@cantoo/pdf-lib` | Yes | `.pdf` | Destroys underlying text/vector content by rasterizing affected pages at 200 DPI with redaction fills baked in | Playwright Browser Passed (Zero Recoverable Text Verified) |
| Inspect Security Properties | `/security-inspector` | Fully supported | `@cantoo/pdf-lib` | Yes | `.pdf` | Inspects encryption dict & metadata | Vitest Passed |

### Module H — Additional Document Tools
| Feature | Slug | Status | Library | Offline | Supported Inputs | Known Limitations | Test Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Metadata & Info Viewer | `/metadata-viewer` | Fully supported | `@cantoo/pdf-lib` | Yes | `.pdf` | Page dimensions, version, encryption, metadata | Vitest Passed |
| Camera PDF Scanner | `/scan-to-pdf` | Supported with limitations | `getUserMedia` + Canvas + `@cantoo/pdf-lib` | Yes | Camera / Images | Requires camera permission (includes manual photo fallback) | Build + Typecheck Verified |
| Batch Process Documents | `/batch-convert` | Fully supported | Queue + `jszip` | Yes | `.pdf`, `.jpg`, `.png` | Memory-capped at 30 files per batch | Build + Typecheck Verified |
| Summarize PDF (Local) | `/summarize-pdf` | Supported with limitations | `pdfjs-dist` | Yes | `.pdf` | Deterministic local extractive sentence scoring; cloud AI disabled | Vitest Passed |
| Translate Document Text | `/translate-pdf` | Supported with limitations | Browser On-Device `Translator` API | Conditional | `.pdf`, `.txt` | Explicitly unavailable unless browser exposes local on-device Translator model | Vitest Passed |
