# Technical Architecture — Offline-First Document Conversion Platform

## 1. Architectural Principles

1. **Zero Server-Side Document Processing**: Every file read, validation, parsing, conversion, compression, OCR, encryption, redaction, and packaging operation executes 100% locally in the user's browser (main thread + Web Workers + WebAssembly).
2. **Modular Engine Registry**: Each tool maps to an independent processing engine implementing a standardized `DocumentEngine<TOptions>` contract (`validateInput`, `process`, `validateOutput`, `cleanup`).
3. **Offline-First PWA**: Static Next.js App Router pages + Service Worker caching (`sw.js`) + IndexedDB-backed Offline Resource Manager for optional heavy assets (Tesseract OCR language packs, PDF.js CMaps/WASM).
4. **Memory & Resource Safety**: Chunked page rendering, virtualized thumbnail grids, `URL.revokeObjectURL` lifecycle management, `AbortSignal` cancellation, and worker termination after processing.
5. **Security & Privacy Hardening**: File-signature (magic bytes) validation, malicious filename sanitization, ZIP decompression ratio/size bomb protection, strict CSP headers (`wasm-unsafe-eval` scoped, no unauthorized external transmission of file bytes or passwords).

## 2. Directory Layout

```text
src/
  app/
    page.tsx                  # Homepage (Hero, Quick Upload, Popular Tools, Directory, FAQ, SEO)
    manifest.ts               # Web App Manifest
    sitemap.ts                # Dynamic XML sitemap
    robots.ts                 # Robots.txt configuration
    tools/                    # Tools directory & category filtering
    [toolSlug]/               # Individual SEO-optimized tool pages (e.g., /merge-pdf, /ocr-pdf)
    offline-manager/          # Offline Resource Manager (cache engines & OCR language packs)
    blog/                     # Educational guides & technical SEO articles
    about/                    # About Us
    contact/                  # Contact Us
    privacy-policy/           # Zero-upload privacy policy & browser storage explanation
    terms/                    # Terms & Conditions
    offline/                  # Offline fallback page
  components/
    layout/                   # Header, Footer, OfflineBanner, PwaInstallPrompt, ConsentBanner
    navigation/               # Mega-menu & category navigation
    upload/                   # Drag-and-drop file dropzone with magic-byte validation
    file-list/                # Reorderable multi-file queue & batch controls
    preview/                  # PDF page thumbnail canvas & output previewer
    editor/                   # Interactive PDF Canvas & annotation/redaction/form editor
    progress/                 # 6-stage deterministic processing pipeline indicator
    download/                 # Single file & JSZip batch download manager
    ads/                      # Configurable Google AdSense slot components (offline-aware)
    common/                   # ToolWorkspace shell, FAQ accordion, JSON-LD injector, Breadcrumbs
  config/
    site.ts                   # Brand name, domain, tagline, AdSense & analytics env config
    tools-registry.ts         # Central registry of all tools, categories, capabilities & SEO metadata
  engines/
    registry.ts               # Engine interface, capability matrix, standardized runner
    pdf/                      # Merge, Split, Extract, Delete, Rotate, Reorder, Duplicate, Crop, Compare, Reverse, Ranges, Insert, Replace, Blank, Watermark, Page Numbers, Headers/Footers, Repair, Metadata, Info
    compression/              # Low/Recommended/High compression, image re-encoding, metadata stripping
    security/                 # Password protect/unlock (@cantoo/pdf-lib / qpdf), permanent raster/content redaction, security inspector
    images/                   # JPG/PNG/SVG/TIFF <-> PDF conversions, image extraction
    word/                     # DOCX <-> PDF, RTF/TXT/MD/HTML <-> PDF (mammoth + docx + structured layout)
    excel/                    # XLSX/CSV <-> PDF, table extraction (exceljs)
    powerpoint/               # PPTX <-> PDF (jszip OOXML parser + pptxgenjs)
    ocr/                      # Tesseract.js worker orchestration, searchable PDF builder, multi-language packs
    editor/                   # Interactive annotation, form filling/creation, visual signatures
    additional/               # EPUB -> PDF, Summarize/Translate (local-availability gated), Camera scanner
  workers/
    pdf.worker.ts             # Dedicated worker setup for PDF.js & heavy PDF operations
    ocr.worker.ts             # Tesseract.js worker wrapper
  lib/
    file-validation.ts        # Magic-byte sniffing, MIME checks, filename sanitization, ZIP bomb guard
    offline-db.ts             # IndexedDB wrapper for cached OCR packs & resource status
    pdfjs-client.ts           # Safe singleton PDF.js loader with local worker & CMaps
    consent.ts                # AdSense & privacy consent state
  types/
    engine.ts                 # Shared processing pipeline types, capability statuses, batch types
    tool.ts                   # Tool metadata & SEO schema types
```

## 3. Standardized Processing Pipeline

Every tool executes through 6 observable states:
1. `FILE_SELECTED` — File picked or dropped; filename sanitized.
2. `FILE_VALIDATED` — Size limits, MIME type, and file magic bytes verified; encrypted PDFs detected early.
3. `LOADING_ENGINE` — Dynamic import of required client-side library / WASM / worker.
4. `PROCESSING` — Incremental progress updates (`0..100%`) with `AbortSignal` support.
5. `VALIDATING_OUTPUT` — Verifies non-empty buffer, valid PDF/ZIP/Office header, and size comparison guards (e.g., compression never claims savings if larger).
6. `READY_TO_DOWNLOAD` — Safe Object URL created and tracked for automatic revocation on reset/unmount.

## 4. Technical Limitations (Browser-Only Architecture)

1. **Office (`DOCX`/`XLSX`/`PPTX`) to PDF Fidelity**: Without a server-side LibreOffice/Word engine (~100MB+ WASM binary), client-side Office-to-PDF conversion reconstructs document structure (paragraphs, headings, tables, spreadsheets, slides, embedded images) via browser layout/Canvas/PDF-lib rendering. Complex proprietary macros, SmartArt, or exact pagination from Microsoft Office may differ slightly; these tools are marked `Supported with limitations` with transparent disclosures.
2. **PDF to Editable Word / Excel / PowerPoint**: Uses PDF.js text-item coordinate clustering, font-size heuristics, line/table boundary detection, and embedded image extraction to construct genuine editable `.docx`, `.xlsx`, and `.pptx` objects (never wrapping page screenshots as fake editable documents). Complex multi-column magazines or vector charts remain approximate (`Supported with limitations`).
3. **Editing Existing PDF Text**: PDF is a display-stream format rather than a reflowable word-processor format. Overlaying new text, redacting, and annotating are fully supported; arbitrary reflow editing of embedded font glyphs in arbitrary third-party PDFs is explicitly distinguished and not falsely advertised.
4. **Cryptographic Digital Signatures vs Visual Signatures**: Adding a drawn/uploaded signature image places a visual signature appearance (`Fully supported`), clearly distinguished from PKCS#7/X.509 certificate-backed cryptographic signing (`Not yet implemented` / requires user certificate).
5. **AI Summarization & Translation**: External cloud AI APIs are prohibited for document privacy. Local summarization/translation uses extractive local heuristics or WebGPU/local browser models when available, and explicitly indicates when a generative neural model is unavailable locally.
6. **PDF/A Conformance**: Generating archival-clean PDFs with embedded metadata and XMP markers is supported with limitations (full VeraPDF ICC color-profile validation is disclosed as approximate).
