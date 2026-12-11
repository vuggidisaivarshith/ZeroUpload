export interface BlogArticle {
  slug: string;
  title: string;
  description: string;
  category: string;
  readingTime: string;
  publishedAt: string;
  relatedToolSlug: string;
  sections: Array<{
    heading: string;
    paragraphs: string[];
  }>;
}

export const BLOG_POSTS: BlogArticle[] = [
  {
    slug: "how-to-merge-pdf-files",
    title: "How to Merge PDF Files Locally Without Uploading",
    description:
      "Learn how client-side PDF combining merges contracts, receipts, and reports right in your browser without exposing confidential files.",
    category: "Organize PDF",
    readingTime: "4 min read",
    publishedAt: "2026-12-01",
    relatedToolSlug: "merge-pdf",
    sections: [
      {
        heading: "Why Local PDF Merging Matters",
        paragraphs: [
          "Traditional online PDF combiners require uploading every file to a third-party server before stitching pages together. When files contain tax identifiers, client agreements, or medical records, uploading creates unnecessary risk.",
          "With browser-based merging, each PDF is read via the File API into volatile RAM, copied cleanly page by page, and saved directly as a new downloadable Blob.",
        ],
      },
      {
        heading: "Step-by-Step Workflow",
        paragraphs: [
          "Open the Merge PDF tool and drop two or more .pdf files. Use the up/down arrows in the queue to lock the exact sequence before clicking Run Merge PDF.",
          "Need to reorder individual pages across files? Switch to Organize PDF to drag thumbnails, rotate sideways scans, or remove cover sheets before exporting.",
        ],
      },
    ],
  },
  {
    slug: "how-to-compress-pdf-without-losing-quality",
    title: "How to Compress PDF Without Losing Quality",
    description:
      "Understand lossless PDF object-stream optimization versus raster downsampling and how to avoid artificially inflated file sizes.",
    category: "Optimize PDF",
    readingTime: "5 min read",
    publishedAt: "2026-12-02",
    relatedToolSlug: "compress-pdf",
    sections: [
      {
        heading: "Choosing Between Low, Recommended, and High Compression",
        paragraphs: [
          "Low compression preserves crisp vector text and original embedded photos while enabling PDF object streams and removing redundant metadata.",
          "Recommended and High compression target oversized scanned documents by re-encoding dense page bitmaps at balanced screen or print DPI.",
        ],
      },
      {
        heading: "Why Honest Size Reporting Matters",
        paragraphs: [
          "Already-compressed vector PDFs sometimes cannot shrink further. Our local validation step verifies the processed byte length against the original file and never claims a reduction when the output is larger.",
        ],
      },
    ],
  },
  {
    slug: "how-to-convert-pdf-to-word",
    title: "How to Convert PDF to Editable Word (DOCX) in Your Browser",
    description:
      "How coordinate clustering, font-size analysis, and table detection rebuild real editable DOCX paragraphs instead of fake screenshots.",
    category: "Convert PDF",
    readingTime: "5 min read",
    publishedAt: "2026-12-03",
    relatedToolSlug: "pdf-to-word",
    sections: [
      {
        heading: "Editable Reconstruction vs Fake Page Screenshots",
        paragraphs: [
          "Wrapping full-page images inside a .docx container produces an uneditable file. Our PDF to Word engine extracts text run coordinates, font weights, headings, lists, and column-aligned tables to emit native Word elements.",
        ],
      },
      {
        heading: "Handling Scanned PDFs",
        paragraphs: [
          "If a PDF was created by a flatbed scanner without an embedded text layer, run OCR PDF first so characters become selectable before exporting to Word.",
        ],
      },
    ],
  },
  {
    slug: "how-to-convert-word-to-pdf",
    title: "How to Convert Word (DOCX) to PDF Privately",
    description:
      "Convert DOCX files to paginated A4 or Letter PDFs with tables, lists, and embedded images 100% locally.",
    category: "Convert to PDF",
    readingTime: "4 min read",
    publishedAt: "2026-12-04",
    relatedToolSlug: "word-to-pdf",
    sections: [
      {
        heading: "Offline DOCX Parsing & Pagination",
        paragraphs: [
          "By combining semantic DOCX extraction with local PDF typesetting, headings, paragraphs, bullet lists, tables, and embedded PNG/JPEG graphics paginate cleanly onto A4, Letter, A3, or A5 pages.",
        ],
      },
    ],
  },
  {
    slug: "how-to-extract-pages-from-pdf",
    title: "How to Extract & Split Pages from a PDF",
    description:
      "Pull exact page ranges like 1-3, 5, odd, or even out of large PDF manuals completely offline.",
    category: "Organize PDF",
    readingTime: "3 min read",
    publishedAt: "2026-12-05",
    relatedToolSlug: "extract-pages",
    sections: [
      {
        heading: "Custom Page Ranges & Split Intervals",
        paragraphs: [
          "Use Extract Pages when you want one new PDF containing specific pages (such as 1-3, 7, 10-12), or use Split PDF to break every page or custom range group into separate files bundled as a ZIP archive.",
        ],
      },
    ],
  },
  {
    slug: "how-to-make-a-pdf-searchable",
    title: "How to Make a Scanned PDF Searchable with Offline OCR",
    description:
      "Cache Tesseract language packs in English, Hindi, Telugu, Tamil, Kannada, or Malayalam and run OCR even in airplane mode.",
    category: "OCR & Extraction",
    readingTime: "5 min read",
    publishedAt: "2026-12-06",
    relatedToolSlug: "ocr-pdf",
    sections: [
      {
        heading: "How Searchable PDFs Work",
        paragraphs: [
          "Optical Character Recognition inspects each rendered page bitmap, recognizes words and bounding boxes, and embeds an invisible selectable text layer aligned directly over the scanned image.",
        ],
      },
      {
        heading: "Caching Languages for Airplane Mode",
        paragraphs: [
          "Visit the Offline Resource Manager once while online to store your chosen language packs in IndexedDB. Afterward, OCR PDF and Image to Text continue working without internet access.",
        ],
      },
    ],
  },
  {
    slug: "how-to-convert-jpg-to-pdf",
    title: "How to Convert JPG and PNG Images to PDF Offline",
    description:
      "Combine photos, scans, or PNG screenshots into a single A4 or Letter PDF with custom orientation and margins.",
    category: "Convert to PDF",
    readingTime: "3 min read",
    publishedAt: "2026-12-07",
    relatedToolSlug: "jpg-to-pdf",
    sections: [
      {
        heading: "Auto-Orientation & Margin Control",
        paragraphs: [
          "When mixing landscape receipts and portrait forms, enable Auto Orientation so each PDF page matches the image proportions cleanly, or select Fit-to-Image for zero borders.",
        ],
      },
    ],
  },
  {
    slug: "how-to-protect-pdf-documents",
    title: "How to Password-Protect & Permanently Redact PDFs",
    description:
      "Understand ISO 32000-2 AES-256 PDF encryption and why true redaction must destroy underlying text instead of drawing black boxes.",
    category: "PDF Security",
    readingTime: "5 min read",
    publishedAt: "2026-12-08",
    relatedToolSlug: "protect-pdf",
    sections: [
      {
        heading: "AES-256 Encryption in the Browser",
        paragraphs: [
          "Using native Web Crypto randomness, Protect PDF encrypts documents with AES-256 and enforces print, copy, and edit permissions without ever transmitting or logging your password.",
        ],
      },
      {
        heading: "Why Black Box Overlays Are Not Redaction",
        paragraphs: [
          "Drawing a black rectangle over text leaves the original text stream intact underneath where anyone can copy-paste it. Our Redact PDF tool flattens affected pages into pixels with redacted boxes burned out, permanently destroying recoverable underlying data.",
        ],
      },
    ],
  },
];

export function getBlogPostBySlug(slug: string): BlogArticle | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}
