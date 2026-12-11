# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: offline.spec.ts >> all advertised offline features work with zero network transmissions after caching
- Location: e2e\offline.spec.ts:62:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/Processing Complete/i)
Expected: visible
Timeout: 45000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText(/Processing Complete/i) with timeout 45000ms
  - waiting for getByText(/Processing Complete/i)

```

```yaml
- status:
  - text: Offline mode active — local PDF, Office, and image tools continue running on your device. Zero uploads required
  - link "Offline Manager":
    - /url: /offline-manager
- banner:
  - link "ZeroUpload Home":
    - /url: /
    - text: ZeroUpload 100% Local & Offline-First
  - navigation "Primary":
    - link "All Tools":
      - /url: /tools
    - link "Convert PDF":
      - /url: /tools?category=pdf-to-other
    - link "Convert to PDF":
      - /url: /tools?category=convert-to-pdf
    - link "Organize PDF":
      - /url: /tools?category=organize-pdf
    - link "Edit PDF":
      - /url: /edit-pdf
    - link "Compress PDF":
      - /url: /compress-pdf
    - link "OCR":
      - /url: /ocr-pdf
    - link "Security":
      - /url: /tools?category=security
    - link "About":
      - /url: /about
  - link "Offline Packs":
    - /url: /offline-manager
  - text: Local Only
- main:
  - navigation "Breadcrumb":
    - list:
      - listitem:
        - link "Home":
          - /url: /
      - listitem:
        - link "OCR & Extraction":
          - /url: /tools?category=ocr-extract
      - listitem: Image to Text (Batch OCR)
  - heading "Image to Text (Batch OCR)" [level=1]
  - paragraph: Extract text from JPG, PNG, WebP, or TIFF screenshots and photos with confidence scores.
  - text: "Supported with limitations Requires cached assets Inputs: JPG, JPEG, PNG, WEBP, TIFF, TIF → Output: TXT"
  - button "Select or drop files to process locally":
    - button "Choose File"
    - paragraph: Select files or drag & drop them here
    - paragraph: "Supported: jpg, jpeg, png, webp, tiff, tif • Max 100 MB per file • Up to 30 files"
    - text: Choose Files
    - paragraph: Your files stay on your device. We do not upload your documents to our servers.
  - text: Selected Files (1) • 5.7 KB total
  - button "Clear All"
  - list:
    - listitem:
      - paragraph: scan.jpg
      - paragraph: JPG • 5.7 KB
      - button "Remove scan.jpg"
  - heading "Processing Options" [level=2]
  - text: Select OCR Language(s) — cache packs in
  - link "Offline Manager":
    - /url: /offline-manager
  - text: for airplane-mode use
  - checkbox "English (English)" [checked]
  - text: English (English)
  - checkbox "Hindi (हिन्दी)"
  - text: Hindi (हिन्दी)
  - checkbox "Telugu (తెలుగు)"
  - text: Telugu (తెలుగు)
  - checkbox "Tamil (தமிழ்)"
  - text: Tamil (தமிழ்)
  - checkbox "Kannada (ಕನ್ನಡ)"
  - text: Kannada (ಕನ್ನಡ)
  - checkbox "Malayalam (മലയാളം)"
  - text: Malayalam (മലയാളം)
  - checkbox "Spanish (Español)"
  - text: Spanish (Español)
  - checkbox "French (Français)"
  - text: French (Français)
  - checkbox "German (Deutsch)"
  - text: German (Deutsch)
  - checkbox "Arabic (العربية)"
  - text: Arabic (العربية)
  - checkbox "Japanese (日本語)"
  - text: Japanese (日本語)
  - checkbox "Chinese (Simplified) (简体中文)"
  - text: Chinese (Simplified) (简体中文)
  - alert: An unexpected local processing error occurred.
  - button "Run Image to Text"
  - button "Reset"
  - status:
    - text: An unexpected local processing error occurred. 0%
    - list:
      - listitem: File selected
      - listitem: Validated
      - listitem: Engine loaded
      - listitem: Processing
      - listitem: Output checked
      - listitem: Ready
  - heading "Privacy Guarantee" [level=2]
  - paragraph: Your files stay on your device. We do not upload your documents to our servers.
  - heading "Offline Compatibility" [level=2]
  - paragraph: Requires cached language pack for offline execution.
  - heading "Local Engine" [level=2]
  - paragraph: tesseract.js + utif • Max 100 MB
  - heading "How to Use Image to Text (Batch OCR)" [level=2]
  - list:
    - listitem: 1 Upload one or multiple images.
    - listitem: 2 Select the language matching your document.
    - listitem: 3 Copy recognized text or download as TXT.
  - heading "Frequently Asked Questions" [level=2]
  - group: Which Indic languages are supported?
  - heading "Related Tools" [level=2]
  - link "Browse all tools →":
    - /url: /tools
  - link "OCR PDF & Searchable PDF Run offline OCR on scanned PDFs in English, Hindi, Telugu, Tamil, Kannada, Malayalam & more. pdf → pdf, txt Open →":
    - /url: /ocr-pdf
    - heading "OCR PDF & Searchable PDF" [level=3]
    - paragraph: Run offline OCR on scanned PDFs in English, Hindi, Telugu, Tamil, Kannada, Malayalam & more.
    - text: pdf → pdf, txt Open →
  - link "Extract Text from PDF Pull all embedded text from PDF pages in reading order with page markers. pdf → txt Open →":
    - /url: /extract-text
    - heading "Extract Text from PDF" [level=3]
    - paragraph: Pull all embedded text from PDF pages in reading order with page markers.
    - text: pdf → txt Open →
  - link "JPG to PDF Combine one or many JPG/JPEG photos into a sized, printable PDF document. jpg, jpeg → pdf Open →":
    - /url: /jpg-to-pdf
    - heading "JPG to PDF" [level=3]
    - paragraph: Combine one or many JPG/JPEG photos into a sized, printable PDF document.
    - text: jpg, jpeg → pdf Open →
- contentinfo:
  - link "ZeroUpload":
    - /url: /
  - paragraph: Every Document Tool. One Place. Built with a strict zero-upload, offline-first browser engine.
  - text: Your files stay on your device. We do not upload your documents to our servers.
  - heading "Popular PDF Tools" [level=3]
  - list:
    - listitem:
      - link "Merge PDF":
        - /url: /merge-pdf
    - listitem:
      - link "Split PDF":
        - /url: /split-pdf
    - listitem:
      - link "Compress PDF":
        - /url: /compress-pdf
    - listitem:
      - link "PDF to Word":
        - /url: /pdf-to-word
    - listitem:
      - link "Word to PDF":
        - /url: /word-to-pdf
    - listitem:
      - link "OCR PDF":
        - /url: /ocr-pdf
  - heading "Platform & Offline" [level=3]
  - list:
    - listitem:
      - link "All Document Tools":
        - /url: /tools
    - listitem:
      - link "Offline Resource Manager":
        - /url: /offline-manager
    - listitem:
      - link "Batch Processing":
        - /url: /batch-convert
    - listitem:
      - link "Interactive PDF Editor":
        - /url: /edit-pdf
    - listitem:
      - link "Guides & Tutorials":
        - /url: /blog
  - heading "Trust & Legal" [level=3]
  - list:
    - listitem:
      - link "About Us":
        - /url: /about
    - listitem:
      - link "Privacy Policy":
        - /url: /privacy-policy
    - listitem:
      - link "Terms & Conditions":
        - /url: /terms
    - listitem:
      - link "Contact Us":
        - /url: /contact
  - paragraph: © 2026 ZeroUpload (example.com). All local processing stays in your browser.
  - paragraph: No user registration • No cloud document storage • Offline-capable PWA
- alert
```

# Test source

```ts
  140 |   await page.goto("/split-pdf");
  141 |   await page.locator('input[type="file"]').setInputFiles({
  142 |     name: "merged.pdf",
  143 |     mimeType: "application/pdf",
  144 |     buffer: merged,
  145 |   });
  146 |   await page.getByRole("button", { name: /Run Split PDF/i }).click();
  147 |   await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });
  148 | 
  149 |   // 6. Compress PDF offline
  150 |   await page.goto("/compress-pdf");
  151 |   await page.locator('input[type="file"]').setInputFiles({
  152 |     name: "a.pdf",
  153 |     mimeType: "application/pdf",
  154 |     buffer: pdfA,
  155 |   });
  156 |   await page.getByRole("button", { name: /Run Compress PDF/i }).click();
  157 |   await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });
  158 | 
  159 |   // 7. Protect & Unlock PDF offline (with password)
  160 |   await page.goto("/protect-pdf");
  161 |   await page.locator('input[type="file"]').setInputFiles({
  162 |     name: "a.pdf",
  163 |     mimeType: "application/pdf",
  164 |     buffer: pdfA,
  165 |   });
  166 |   await page.getByPlaceholder("Enter strong password").fill(secretPassword);
  167 |   await page.getByRole("button", { name: /Run Protect PDF/i }).click();
  168 |   await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });
  169 |   const protectedPdf = await downloadFirst(page);
  170 | 
  171 |   await page.goto("/unlock-pdf");
  172 |   await page.locator('input[type="file"]').setInputFiles({
  173 |     name: "locked.pdf",
  174 |     mimeType: "application/pdf",
  175 |     buffer: protectedPdf,
  176 |   });
  177 |   await page.getByPlaceholder("Enter PDF password").fill(secretPassword);
  178 |   await page.getByRole("button", { name: /Run Unlock PDF/i }).click();
  179 |   await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });
  180 |   const unlockedPdf = await downloadFirst(page);
  181 |   expect((await PDFDocument.load(unlockedPdf)).getPageCount()).toBe(1);
  182 | 
  183 |   // 8. PDF to JPG offline
  184 |   await page.goto("/pdf-to-jpg");
  185 |   await page.locator('input[type="file"]').setInputFiles({
  186 |     name: "a.pdf",
  187 |     mimeType: "application/pdf",
  188 |     buffer: pdfA,
  189 |   });
  190 |   await page.getByRole("button", { name: /Run PDF to JPG/i }).click();
  191 |   await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });
  192 | 
  193 |   // 9. PDF to Word & Word to PDF offline
  194 |   await page.goto("/pdf-to-word");
  195 |   await page.locator('input[type="file"]').setInputFiles({
  196 |     name: "a.pdf",
  197 |     mimeType: "application/pdf",
  198 |     buffer: pdfA,
  199 |   });
  200 |   await page.getByRole("button", { name: /Run PDF to Word/i }).click();
  201 |   await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });
  202 | 
  203 |   await page.goto("/word-to-pdf");
  204 |   await page.locator('input[type="file"]').setInputFiles({
  205 |     name: "doc.docx",
  206 |     mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  207 |     buffer: docxBuf,
  208 |   });
  209 |   await page.getByRole("button", { name: /Run Word to PDF/i }).click();
  210 |   await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });
  211 | 
  212 |   // 10. Extract Text & Summarize PDF offline
  213 |   await page.goto("/extract-text");
  214 |   await page.locator('input[type="file"]').setInputFiles({
  215 |     name: "a.pdf",
  216 |     mimeType: "application/pdf",
  217 |     buffer: pdfA,
  218 |   });
  219 |   await page.getByRole("button", { name: /Run Extract Text/i }).click();
  220 |   await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });
  221 |   await expect(page.locator("pre")).toContainText("Offline Document Alpha");
  222 | 
  223 |   await page.goto("/summarize-pdf");
  224 |   await page.locator('input[type="file"]').setInputFiles({
  225 |     name: "a.pdf",
  226 |     mimeType: "application/pdf",
  227 |     buffer: pdfA,
  228 |   });
  229 |   await page.getByRole("button", { name: /Run Summarize PDF/i }).click();
  230 |   await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 20_000 });
  231 | 
  232 |   // 11. Offline OCR (Image to Text & OCR PDF using cached eng pack)
  233 |   await page.goto("/image-to-text");
  234 |   await page.locator('input[type="file"]').first().setInputFiles({
  235 |     name: "scan.jpg",
  236 |     mimeType: "image/jpeg",
  237 |     buffer: ocrJpg,
  238 |   });
  239 |   await page.getByRole("button", { name: /Run Image to Text/i }).click();
> 240 |   await expect(page.getByText(/Processing Complete/i)).toBeVisible({ timeout: 45_000 });
      |                                                        ^ Error: expect(locator).toBeVisible() failed
  241 |   await expect(page.locator("pre")).toContainText("OFFLINE 2026");
  242 | 
  243 |   // Confirm zero network transmissions occurred
  244 |   expect(nonGetRequests).toEqual([]);
  245 |   expect(externalRequests).toEqual([]);
  246 |   expect(leakedPayloads).toEqual([]);
  247 | });
  248 | 
```