# Third-Party Library License Inventory

All client-side processing libraries were selected for permissive, commercially compatible open-source licensing (MIT, BSD, Apache-2.0, ISC). No AGPL/proprietary server dependencies are used.

| Package | Version | License | Role in Platform | Commercial Compatibility |
| :--- | :--- | :--- | :--- | :--- |
| `next` | `16.5.1` | MIT | React App Router framework, SSG/PWA | Yes |
| `react` / `react-dom` | `19.3.1` | MIT | UI rendering | Yes |
| `tailwindcss` | `4.3.3` | MIT | Styling system | Yes |
| `lucide-react` | latest installed | ISC | Vector UI icons | Yes |
| `pdfjs-dist` | latest installed | Apache-2.0 | PDF rendering, text/font/coordinate extraction, image operator inspection | Yes (preserve Apache-2.0 notice) |
| `@cantoo/pdf-lib` | latest installed | MIT | PDF creation, page manipulation, encryption/decryption, form fields, annotations | Yes |
| `@pdf-lib/fontkit` | latest installed | MIT | Custom/Unicode TrueType & OpenType font embedding in PDFs | Yes |
| `jszip` | latest installed | MIT OR GPL-3.0-or-later | Office Open XML (`.docx`, `.xlsx`, `.pptx`, `.epub`) parsing & batch `.zip` creation (used under MIT) | Yes |
| `mammoth` | latest installed | BSD-2-Clause | Semantic HTML & image extraction from `.docx` | Yes |
| `docx` | latest installed | MIT | Native `.docx` document generation | Yes |
| `exceljs` | latest installed | MIT | `.xlsx` & `.csv` reading, writing, styles, formulas & worksheet structure | Yes |
| `pptxgenjs` | latest installed | MIT | Native `.pptx` presentation generation | Yes |
| `tesseract.js` | latest installed | Apache-2.0 | Client-side WASM OCR & language packs | Yes (preserve Apache-2.0 notice) |
| `utif` | latest installed | MIT | Client-side TIFF decoding & multi-page TIFF encoding | Yes |
| `diff` | latest installed | BSD-3-Clause | Text comparison for PDF Compare tool | Yes |
| `vitest` | latest installed | MIT | Unit & integration test runner | Yes (dev only) |
| `@playwright/test` | latest installed | Apache-2.0 | End-to-end browser & offline verification | Yes (dev only) |

> **Note on SheetJS (`xlsx`)**: Newer SheetJS releases moved off npm with custom terms; therefore, this platform uses **`exceljs` (MIT)** exclusively for Excel processing to guarantee clean commercial MIT licensing.
> **Note on MuPDF**: MuPDF is AGPL-3.0 and was intentionally avoided for commercial compatibility; PDF rendering uses **`pdfjs-dist` (Apache-2.0)** and manipulation/encryption uses **`@cantoo/pdf-lib` (MIT)**.
