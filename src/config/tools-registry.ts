import type {
  ToolCategoryId,
  ToolCategoryMeta,
  ToolDefinition,
} from "@/types/tool";

export const TOOL_CATEGORIES: ToolCategoryMeta[] = [
  {
    id: "organize-pdf",
    name: "Organize PDF",
    description:
      "Merge, split, extract, reorder, rotate, crop, and compare PDF pages locally.",
    href: "/tools?category=organize-pdf",
  },
  {
    id: "compress-optimize",
    name: "Compress & Optimize",
    description:
      "Reduce PDF file size, optimize embedded images, strip metadata, and repair PDFs.",
    href: "/tools?category=compress-optimize",
  },
  {
    id: "pdf-to-other",
    name: "Convert from PDF",
    description:
      "Transform PDFs into Word, Excel, PowerPoint, images, HTML, Markdown, CSV, and text.",
    href: "/tools?category=pdf-to-other",
  },
  {
    id: "convert-to-pdf",
    name: "Convert to PDF",
    description:
      "Convert Word, Excel, PowerPoint, JPG, PNG, SVG, TIFF, HTML, RTF, and EPUB to PDF.",
    href: "/tools?category=convert-to-pdf",
  },
  {
    id: "edit-pdf",
    name: "Edit & Annotate PDF",
    description:
      "Add text, images, highlights, shapes, signatures, watermarks, page numbers, and forms.",
    href: "/tools?category=edit-pdf",
  },
  {
    id: "ocr-extract",
    name: "OCR & Extraction",
    description:
      "Recognize text in scanned PDFs and images, create searchable PDFs, and extract tables or media.",
    href: "/tools?category=ocr-extract",
  },
  {
    id: "security",
    name: "PDF Security",
    description:
      "Encrypt PDFs with passwords, unlock authorized files, inspect permissions, and permanently redact.",
    href: "/tools?category=security",
  },
  {
    id: "additional",
    name: "More Document Tools",
    description:
      "Inspect metadata, batch convert, scan via camera, and summarize or translate locally.",
    href: "/tools?category=additional",
  },
];

export const TOOLS_REGISTRY: ToolDefinition[] = [
  // ================= MODULE A: ORGANIZE PDF =================
  {
    slug: "merge-pdf",
    name: "Merge PDF",
    shortTitle: "Merge PDF",
    description:
      "Combine multiple PDF files into one organized document in seconds on your device.",
    category: "organize-pdf",
    popular: true,
    iconName: "Combine",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 250,
    allowMultiple: true,
    minFiles: 2,
    browserCompatibility: "All modern desktop & mobile browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "Merge PDF Files Offline — Free Private PDF Combiner",
    seoDescription:
      "Combine multiple PDF documents in your browser without uploading files to any server. Fast, free, and works offline.",
    instructions: [
      "Select or drag and drop two or more PDF files into the dropzone.",
      "Drag or use the arrow buttons to arrange the exact merge order.",
      "Click Merge PDF to combine all pages locally and download the output.",
    ],
    faqs: [
      {
        question: "Are my PDF files uploaded to a server when merging?",
        answer:
          "No. All PDF pages are read and combined directly inside your browser using local memory.",
      },
      {
        question: "Can I merge password-protected PDFs?",
        answer:
          "Encrypted PDFs should first be unlocked with the authorized password using Unlock PDF before merging.",
      },
    ],
    relatedSlugs: ["split-pdf", "reorder-pages", "compress-pdf"],
  },
  {
    slug: "split-pdf",
    name: "Split PDF",
    shortTitle: "Split PDF",
    description:
      "Split a PDF into individual pages or custom page ranges with instant ZIP download.",
    category: "organize-pdf",
    popular: true,
    iconName: "Scissors",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf", "zip"],
    maxFileSizeMB: 250,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib", "jszip"],
    status: "fully-supported",
    seoTitle: "Split PDF Online & Offline — Extract Custom Page Ranges",
    seoDescription:
      "Split any PDF into single pages or custom page ranges locally in your browser. Zero file uploads.",
    instructions: [
      "Upload a PDF file from your device.",
      "Choose to split every page, split by fixed interval, or enter custom ranges (e.g. 1-3, 4-6).",
      "Download individual PDFs or all parts packaged in a single ZIP archive.",
    ],
    faqs: [
      {
        question: "How do custom page ranges work?",
        answer:
          "Enter comma-separated pages or ranges such as 1-3, 5, 8-10 to create one PDF per range or a combined selection.",
      },
    ],
    relatedSlugs: ["extract-pages", "merge-pdf", "delete-pages"],
  },
  {
    slug: "extract-pages",
    name: "Extract PDF Pages",
    shortTitle: "Extract Pages",
    description:
      "Pick specific pages or ranges from a PDF and save them as a clean new document.",
    category: "organize-pdf",
    iconName: "FileOutput",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 250,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib", "pdfjs-dist"],
    status: "fully-supported",
    seoTitle: "Extract Pages from PDF Locally — Private Page Extractor",
    seoDescription:
      "Select and extract specific pages from any PDF document directly on your device.",
    instructions: [
      "Load your PDF to inspect page thumbnails.",
      "Click the pages you want to keep or type a custom page range.",
      "Extract and download the new PDF immediately.",
    ],
    faqs: [
      {
        question: "Does extracting pages alter the original file?",
        answer:
          "No, your original file on disk stays untouched; a brand-new PDF is generated in browser memory.",
      },
    ],
    relatedSlugs: ["delete-pages", "split-pdf", "organize-pdf"],
  },
  {
    slug: "delete-pages",
    name: "Delete PDF Pages",
    shortTitle: "Delete Pages",
    description:
      "Remove unwanted pages from any PDF document visually with thumbnail previews.",
    category: "organize-pdf",
    iconName: "Trash2",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 250,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib", "pdfjs-dist"],
    status: "fully-supported",
    seoTitle: "Delete PDF Pages Free & Offline — Remove Pages Locally",
    seoDescription:
      "Delete unwanted pages from a PDF file right in your browser without uploading.",
    instructions: [
      "Open a PDF file to view its pages.",
      "Select the page numbers or thumbnails you want to remove.",
      "Process and download the updated PDF.",
    ],
    faqs: [
      {
        question: "Can I delete multiple non-consecutive pages at once?",
        answer:
          "Yes, select any combination of pages in the visual grid or enter ranges like 2, 4-6.",
      },
    ],
    relatedSlugs: ["extract-pages", "reorder-pages", "organize-pdf"],
  },
  {
    slug: "reorder-pages",
    name: "Reorder PDF Pages",
    shortTitle: "Reorder Pages",
    description:
      "Drag and drop PDF page thumbnails into any order and save your rearranged PDF.",
    category: "organize-pdf",
    iconName: "ArrowUpDown",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 250,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib", "pdfjs-dist"],
    status: "fully-supported",
    seoTitle: "Reorder PDF Pages — Rearrange PDF Order Offline",
    seoDescription:
      "Visually rearrange PDF pages by dragging thumbnails in your browser with full privacy.",
    instructions: [
      "Select a PDF to render page thumbnails.",
      "Drag or move pages to your preferred sequence.",
      "Export the reordered PDF.",
    ],
    faqs: [
      {
        question: "Are bookmarks or page dimensions preserved?",
        answer:
          "Each page retains its original media box, vector text, and embedded graphics.",
      },
    ],
    relatedSlugs: ["organize-pdf", "reverse-pdf", "merge-pdf"],
  },
  {
    slug: "rotate-pdf",
    name: "Rotate PDF",
    shortTitle: "Rotate PDF",
    description:
      "Rotate all PDF pages or specific pages by 90°, 180°, or 270° permanently.",
    category: "organize-pdf",
    popular: true,
    iconName: "RotateCw",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 250,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib", "pdfjs-dist"],
    status: "fully-supported",
    seoTitle: "Rotate PDF Pages Permanently — Free Offline PDF Rotator",
    seoDescription:
      "Fix upside-down or sideways PDF pages permanently in your browser without uploads.",
    instructions: [
      "Select the PDF file you need to rotate.",
      "Choose 90° clockwise, 90° counter-clockwise, or 180° for all or selected pages.",
      "Save and download the permanently rotated PDF.",
    ],
    faqs: [
      {
        question: "Does rotating reduce PDF quality?",
        answer:
          "No. Rotation updates the PDF page rotation metadata cleanly without re-compressing text or images.",
      },
    ],
    relatedSlugs: ["organize-pdf", "crop-pdf", "merge-pdf"],
  },
  {
    slug: "organize-pdf",
    name: "Organize PDF",
    shortTitle: "Organize PDF",
    description:
      "All-in-one visual PDF page organizer: reorder, rotate, duplicate, and delete pages.",
    category: "organize-pdf",
    iconName: "LayoutGrid",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 250,
    allowMultiple: true,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib", "pdfjs-dist"],
    status: "fully-supported",
    seoTitle: "Organize PDF Pages Visually — Reorder, Rotate & Delete",
    seoDescription:
      "Manage PDF pages in a fast visual workspace: combine files, reorder, rotate, duplicate, and remove pages locally.",
    instructions: [
      "Upload one or more PDF files.",
      "Use the thumbnail controls to rotate, duplicate, move, or delete any page.",
      "Click Export PDF to build your finalized document.",
    ],
    faqs: [
      {
        question: "Can I combine pages from multiple PDFs here?",
        answer:
          "Yes, add multiple PDFs and arrange all their pages together before exporting.",
      },
    ],
    relatedSlugs: ["merge-pdf", "reorder-pages", "duplicate-pages"],
  },
  {
    slug: "duplicate-pages",
    name: "Duplicate PDF Pages",
    shortTitle: "Duplicate Pages",
    description:
      "Clone specific pages one or more times inside your PDF document.",
    category: "organize-pdf",
    iconName: "Copy",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 250,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "Duplicate PDF Pages — Clone Pages Locally",
    seoDescription:
      "Repeat or duplicate selected pages within a PDF file directly in your browser.",
    instructions: [
      "Upload your PDF file.",
      "Specify which pages to duplicate and how many copies to insert.",
      "Download the updated PDF.",
    ],
    faqs: [
      {
        question: "Where are duplicated pages inserted?",
        answer:
          "Duplicated pages can be placed immediately after the original page or appended to the end.",
      },
    ],
    relatedSlugs: ["organize-pdf", "add-blank-pages", "insert-pages"],
  },
  {
    slug: "crop-pdf",
    name: "Crop PDF",
    shortTitle: "Crop PDF",
    description:
      "Trim margins or adjust visible page boundaries across all or selected PDF pages.",
    category: "organize-pdf",
    iconName: "Crop",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 250,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "supported-with-limitations",
    limitations: [
      "Cropping updates the PDF CropBox/MediaBox visibility bounds; hidden content outside the crop box is not permanently deleted. Use Redact PDF to permanently destroy sensitive content.",
    ],
    seoTitle: "Crop PDF Margins Offline — Trim PDF Pages Locally",
    seoDescription:
      "Trim whitespace and adjust PDF page margins right in your browser.",
    instructions: [
      "Upload your PDF document.",
      "Enter top, right, bottom, and left margin trims in points or millimeters.",
      "Apply crop to all pages or a specific page range and download.",
    ],
    faqs: [
      {
        question: "Does cropping remove sensitive data outside the visible box?",
        answer:
          "No. Standard PDF cropping adjusts the visible CropBox. For permanent data removal, use Redact PDF.",
      },
    ],
    relatedSlugs: ["rotate-pdf", "redact-pdf", "edit-pdf"],
  },
  {
    slug: "compare-pdf",
    name: "Compare PDF Documents",
    shortTitle: "Compare PDF",
    description:
      "Compare two PDF documents side by side for text differences and page-by-page changes.",
    category: "organize-pdf",
    iconName: "GitCompare",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["txt", "html"],
    maxFileSizeMB: 150,
    allowMultiple: true,
    minFiles: 2,
    maxFiles: 2,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist", "diff"],
    status: "fully-supported",
    seoTitle: "Compare Two PDFs Offline — Find Text & Visual Differences",
    seoDescription:
      "Compare two versions of a PDF document locally in your browser to highlight text additions and deletions.",
    instructions: [
      "Select the original PDF first and the revised PDF second.",
      "Run local comparison to inspect text diffs and page counts.",
      "Export a clean comparison report if needed.",
    ],
    faqs: [
      {
        question: "Can it compare scanned PDFs?",
        answer:
          "Text diff requires selectable text; for scanned PDFs, run OCR PDF first or use visual page comparison.",
      },
    ],
    relatedSlugs: ["ocr-pdf", "extract-text", "metadata-viewer"],
  },
  {
    slug: "reverse-pdf",
    name: "Reverse PDF Pages",
    shortTitle: "Reverse PDF",
    description:
      "Flip the entire page order of a PDF from last page to first in one click.",
    category: "organize-pdf",
    iconName: "ArrowDownUp",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 250,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "Reverse PDF Page Order Offline — Flip Pages Backwards",
    seoDescription:
      "Reverse the order of pages in any PDF document locally without uploading.",
    instructions: [
      "Choose your PDF file.",
      "Click Reverse Pages to invert the page sequence.",
      "Download the reversed PDF.",
    ],
    faqs: [
      {
        question: "When is reversing PDF order useful?",
        answer:
          "It is ideal for fixing duplex scanner batches fed in reverse order.",
      },
    ],
    relatedSlugs: ["reorder-pages", "organize-pdf", "rotate-pdf"],
  },
  {
    slug: "insert-pages",
    name: "Insert PDF Pages",
    shortTitle: "Insert Pages",
    description:
      "Insert pages from a second PDF at any page position inside your main PDF.",
    category: "organize-pdf",
    iconName: "FilePlus2",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 250,
    allowMultiple: true,
    minFiles: 2,
    maxFiles: 2,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "Insert Pages into PDF — Add Pages from Another PDF",
    seoDescription:
      "Insert pages from a secondary PDF into a specific position in your target PDF locally.",
    instructions: [
      "Upload the base PDF first and the source PDF to insert second.",
      "Set the insertion page position (0 for beginning, or after page N).",
      "Download the combined PDF.",
    ],
    faqs: [
      {
        question: "Can I insert only certain pages from the second PDF?",
        answer:
          "Yes, specify an optional page range from the second document.",
      },
    ],
    relatedSlugs: ["replace-pages", "merge-pdf", "add-blank-pages"],
  },
  {
    slug: "replace-pages",
    name: "Replace PDF Pages",
    shortTitle: "Replace Pages",
    description:
      "Swap out specific pages in a PDF with replacement pages from another PDF.",
    category: "organize-pdf",
    iconName: "Replace",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 250,
    allowMultiple: true,
    minFiles: 2,
    maxFiles: 2,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "Replace PDF Pages Offline — Swap Pages Between PDFs",
    seoDescription:
      "Replace outdated pages in a PDF document using pages from another PDF completely offline.",
    instructions: [
      "Upload the target PDF first and the replacement PDF second.",
      "Specify which target page number(s) to replace.",
      "Process and download the updated PDF.",
    ],
    faqs: [
      {
        question: "What happens if the replacement PDF has multiple pages?",
        answer:
          "Pages starting at the target index are replaced sequentially or according to your specified range.",
      },
    ],
    relatedSlugs: ["insert-pages", "delete-pages", "organize-pdf"],
  },
  {
    slug: "add-blank-pages",
    name: "Add Blank Pages to PDF",
    shortTitle: "Add Blank Pages",
    description:
      "Insert blank pages matching your PDF dimensions before, after, or between existing pages.",
    category: "organize-pdf",
    iconName: "FilePlus",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 250,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "Add Blank Pages to PDF — Insert Empty Pages Offline",
    seoDescription:
      "Insert blank pages into any PDF for duplex printing, cover sheets, or notes.",
    instructions: [
      "Select your PDF file.",
      "Choose where to insert blank pages and how many to add.",
      "Download the updated PDF.",
    ],
    faqs: [
      {
        question: "What page size do the blank pages use?",
        answer:
          "Blank pages automatically match the dimensions of the surrounding page (or standard A4/Letter if chosen).",
      },
    ],
    relatedSlugs: ["insert-pages", "duplicate-pages", "add-page-numbers"],
  },

  // ================= MODULE B: COMPRESS & OPTIMIZE =================
  {
    slug: "compress-pdf",
    name: "Compress PDF",
    shortTitle: "Compress PDF",
    description:
      "Shrink PDF file size locally with Low, Recommended, or High compression presets.",
    category: "compress-optimize",
    popular: true,
    iconName: "Minimize2",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 250,
    allowMultiple: true,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib", "pdfjs-dist"],
    status: "supported-with-limitations",
    limitations: [
      "Low compression strips metadata and uses PDF object streams without rasterizing text. High compression re-encodes dense pages as optimized JPEG streams; if an already-optimized PDF cannot be made smaller, the tool transparently notifies you instead of reporting false savings.",
    ],
    seoTitle: "Compress PDF Offline — Reduce PDF Size Without Uploading",
    seoDescription:
      "Reduce PDF file size right in your browser with selectable quality levels and honest size metrics.",
    instructions: [
      "Drop one or more PDF files.",
      "Pick Maximum Quality (Low compression), Balanced (Recommended), or Smallest File (High compression).",
      "Inspect exact original vs processed file sizes before downloading.",
    ],
    faqs: [
      {
        question: "What if the compressed file turns out larger than the original?",
        answer:
          "Our validation engine checks output size strictly and never claims a size reduction if the processed PDF is larger.",
      },
    ],
    relatedSlugs: ["optimize-pdf-images", "remove-metadata", "repair-pdf"],
  },
  {
    slug: "optimize-pdf-images",
    name: "Optimize PDF Images",
    shortTitle: "Optimize Images",
    description:
      "Downsample and re-encode oversized raster graphics inside PDFs to cut file weight.",
    category: "compress-optimize",
    iconName: "ImageDown",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 200,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist", "@cantoo/pdf-lib"],
    status: "supported-with-limitations",
    seoTitle: "Optimize Embedded PDF Images — Reduce Image Weight Offline",
    seoDescription:
      "Compress oversized images inside PDF files locally using adjustable DPI and JPEG quality.",
    instructions: [
      "Upload a PDF with heavy scans or photos.",
      "Choose target DPI (e.g. 150 DPI for screen, 200 DPI for print) and quality.",
      "Compare sizes and download.",
    ],
    faqs: [
      {
        question: "Does this work well on scanned PDFs?",
        answer:
          "Yes, scanned PDFs often shrink by 50–80% when re-encoded at balanced screen/print DPI.",
      },
    ],
    relatedSlugs: ["compress-pdf", "pdf-to-jpg", "ocr-pdf"],
  },
  {
    slug: "repair-pdf",
    name: "Repair PDF",
    shortTitle: "Repair PDF",
    description:
      "Attempt local structural recovery of damaged cross-reference tables or streams.",
    category: "compress-optimize",
    iconName: "Wrench",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 150,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib", "pdfjs-dist"],
    status: "supported-with-limitations",
    limitations: [
      "Best-effort structural re-serialization or page recovery. Severely truncated or binary-zeroed PDFs cannot be reconstructed by any client-side parser.",
    ],
    seoTitle: "Repair Damaged PDF Offline — Recover Broken PDF Structure",
    seoDescription:
      "Rebuild broken PDF cross-reference tables and recover readable pages locally in your browser.",
    instructions: [
      "Upload the damaged PDF file.",
      "Run structural recovery (re-parse and re-serialize, with raster fallback for unreadable streams).",
      "Verify the recovered page count and download.",
    ],
    faqs: [
      {
        question: "Can every corrupted PDF be repaired?",
        answer:
          "No. Files missing critical page objects or truncated mid-stream can only be partially recovered or may fail validation.",
      },
    ],
    relatedSlugs: ["compress-pdf", "metadata-viewer", "security-inspector"],
  },

  // ================= MODULE C: PDF TO OTHER FORMATS =================
  {
    slug: "pdf-to-word",
    name: "PDF to Word",
    shortTitle: "PDF to Word",
    description:
      "Reconstruct PDF text, headings, tables, and embedded images into an editable DOCX file.",
    category: "pdf-to-other",
    popular: true,
    iconName: "FileText",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["docx"],
    maxFileSizeMB: 150,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist", "docx"],
    status: "supported-with-limitations",
    limitations: [
      "Reconstructs real editable paragraphs, headings, tables, and images using PDF coordinate and font analysis (never fake page screenshots). Complex multi-column magazine layouts may require manual alignment. Scanned PDFs without text layers are detected and routed to OCR.",
    ],
    seoTitle: "PDF to Word (DOCX) Offline — Editable Local PDF Converter",
    seoDescription:
      "Convert PDF to editable Microsoft Word (.docx) locally in your browser using coordinate and layout reconstruction.",
    instructions: [
      "Select a PDF file containing selectable text.",
      "Wait for local layout analysis to reconstruct paragraphs, tables, and images.",
      "Download your editable .docx document.",
    ],
    faqs: [
      {
        question: "Does it just paste screenshots of pages into Word?",
        answer:
          "No. It analyzes text coordinates, font sizes, line breaks, and table grids to build native editable Word paragraphs and tables.",
      },
      {
        question: "What if my PDF is a scanned image?",
        answer:
          "The converter detects image-only PDFs automatically and recommends running OCR PDF or enabling local OCR.",
      },
    ],
    relatedSlugs: ["word-to-pdf", "ocr-pdf", "pdf-to-markdown"],
  },
  {
    slug: "pdf-to-excel",
    name: "PDF to Excel",
    shortTitle: "PDF to Excel",
    description:
      "Detect tabular columns and rows in PDFs and export them to structured XLSX spreadsheets.",
    category: "pdf-to-other",
    popular: true,
    iconName: "Table",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["xlsx"],
    maxFileSizeMB: 150,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist", "exceljs"],
    status: "supported-with-limitations",
    limitations: [
      "Uses coordinate clustering to infer table rows and column boundaries. Irregular multi-line cells or borderless multi-column prose may require cleanup in Excel.",
    ],
    seoTitle: "PDF to Excel (XLSX) Offline — Extract PDF Tables Locally",
    seoDescription:
      "Extract tables from PDF files into editable Excel (.xlsx) workbooks completely offline.",
    instructions: [
      "Upload a PDF containing tables or financial statements.",
      "Choose whether to merge all pages into one worksheet or one sheet per page.",
      "Download the generated .xlsx workbook.",
    ],
    faqs: [
      {
        question: "Are numeric values kept as numbers in Excel?",
        answer:
          "Yes, clean numeric cells are parsed into native spreadsheet numbers where appropriate.",
      },
    ],
    relatedSlugs: ["pdf-to-csv", "extract-tables", "excel-to-pdf"],
  },
  {
    slug: "pdf-to-pptx",
    name: "PDF to PowerPoint",
    shortTitle: "PDF to PowerPoint",
    description:
      "Rebuild PDF pages into editable PowerPoint slides with positioned text boxes and images.",
    category: "pdf-to-other",
    iconName: "Presentation",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pptx"],
    maxFileSizeMB: 150,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist", "pptxgenjs"],
    status: "supported-with-limitations",
    limitations: [
      "Reconstructs positioned text boxes and extracted images into editable PPTX slides matching original page aspect ratios. Complex vector illustrations are omitted or approximate.",
    ],
    seoTitle: "PDF to PowerPoint (PPTX) Offline — Local Slide Converter",
    seoDescription:
      "Convert PDF slides into editable PowerPoint (.pptx) presentations right inside your browser.",
    instructions: [
      "Select a PDF presentation or document.",
      "The engine maps text blocks and embedded images onto PowerPoint slides.",
      "Download your editable .pptx deck.",
    ],
    faqs: [
      {
        question: "Can I edit the text inside PowerPoint afterward?",
        answer:
          "Yes, extracted text runs are placed into native editable PowerPoint text frames.",
      },
    ],
    relatedSlugs: ["ppt-to-pdf", "pdf-to-word", "pdf-to-jpg"],
  },
  {
    slug: "pdf-to-jpg",
    name: "PDF to JPG",
    shortTitle: "PDF to JPG",
    description:
      "Render every PDF page as a crisp high-resolution JPG image in your browser.",
    category: "pdf-to-other",
    popular: true,
    iconName: "Image",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["jpg", "zip"],
    maxFileSizeMB: 200,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist", "jszip"],
    status: "fully-supported",
    seoTitle: "PDF to JPG Offline — Convert PDF Pages to JPEG Images",
    seoDescription:
      "Convert PDF pages to high-resolution JPG images locally on your device. Download individually or as ZIP.",
    instructions: [
      "Upload your PDF file.",
      "Select output DPI/scale (72–300 DPI) and JPEG quality.",
      "Download individual JPGs or all pages as a ZIP archive.",
    ],
    faqs: [
      {
        question: "What DPI should I choose?",
        answer:
          "150 DPI is crisp for screen sharing and email; 300 DPI is ideal for printing.",
      },
    ],
    relatedSlugs: ["pdf-to-png", "jpg-to-pdf", "pdf-to-tiff"],
  },
  {
    slug: "pdf-to-png",
    name: "PDF to PNG",
    shortTitle: "PDF to PNG",
    description:
      "Convert PDF pages into lossless PNG images with sharp typography and diagrams.",
    category: "pdf-to-other",
    iconName: "FileImage",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["png", "zip"],
    maxFileSizeMB: 200,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist", "jszip"],
    status: "fully-supported",
    seoTitle: "PDF to PNG Offline — Lossless PDF Page Renderer",
    seoDescription:
      "Export PDF pages to lossless PNG images directly in your browser with zero uploads.",
    instructions: [
      "Drop a PDF file.",
      "Pick your rendering resolution scale.",
      "Download PNG files individually or zipped.",
    ],
    faqs: [
      {
        question: "Why choose PNG over JPG for PDFs?",
        answer:
          "PNG uses lossless compression, keeping crisp text edges, charts, and line art free of JPEG artifacts.",
      },
    ],
    relatedSlugs: ["pdf-to-jpg", "png-to-pdf", "extract-images"],
  },
  {
    slug: "pdf-to-tiff",
    name: "PDF to TIFF",
    shortTitle: "PDF to TIFF",
    description:
      "Export PDF pages into a standard multi-page TIFF file for archival and fax workflows.",
    category: "pdf-to-other",
    iconName: "Layers",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["tiff"],
    maxFileSizeMB: 150,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist", "utif"],
    status: "fully-supported",
    seoTitle: "PDF to Multi-Page TIFF Offline — Local TIFF Exporter",
    seoDescription:
      "Convert PDF documents into multi-page TIFF images directly on your device.",
    instructions: [
      "Upload your PDF file.",
      "Select render scale (e.g. 150 or 200 DPI).",
      "Download the combined multi-page .tiff file.",
    ],
    faqs: [
      {
        question: "Are all pages packed into a single TIFF file?",
        answer:
          "Yes, UTIF writes a standard multi-IFD TIFF containing every rendered PDF page.",
      },
    ],
    relatedSlugs: ["tiff-to-pdf", "pdf-to-png", "pdf-to-pdfa"],
  },
  {
    slug: "pdf-to-txt",
    name: "PDF to TXT",
    shortTitle: "PDF to TXT",
    description:
      "Extract clean plain text in reading order from any text-based PDF document.",
    category: "pdf-to-other",
    iconName: "FileType",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["txt"],
    maxFileSizeMB: 200,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist"],
    status: "fully-supported",
    seoTitle: "PDF to TXT Offline — Plain Text Extractor",
    seoDescription:
      "Extract plain text from PDF files locally in your browser in seconds.",
    instructions: [
      "Select a PDF file.",
      "Click Convert to extract text page by page.",
      "Copy the preview text or download as a .txt file.",
    ],
    faqs: [
      {
        question: "What if the extracted text is empty?",
        answer:
          "An empty result indicates a scanned/image-only PDF; use OCR PDF instead.",
      },
    ],
    relatedSlugs: ["extract-text", "ocr-pdf", "pdf-to-markdown"],
  },
  {
    slug: "pdf-to-html",
    name: "PDF to HTML",
    shortTitle: "PDF to HTML",
    description:
      "Convert PDF text, headings, and structure into a clean standalone HTML5 document.",
    category: "pdf-to-other",
    iconName: "Code",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["html"],
    maxFileSizeMB: 150,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist"],
    status: "fully-supported",
    seoTitle: "PDF to HTML Offline — Clean Semantic HTML Converter",
    seoDescription:
      "Convert PDF documents into responsive standalone HTML files locally in your browser.",
    instructions: [
      "Upload a text-based PDF.",
      "Convert to semantic HTML with headings and paragraphs.",
      "Download the .html file.",
    ],
    faqs: [
      {
        question: "Is the generated HTML safe from XSS scripts?",
        answer:
          "Yes, all extracted PDF text strings are strictly HTML-escaped.",
      },
    ],
    relatedSlugs: ["html-to-pdf", "pdf-to-markdown", "pdf-to-word"],
  },
  {
    slug: "pdf-to-rtf",
    name: "PDF to RTF",
    shortTitle: "PDF to RTF",
    description:
      "Export PDF content to Rich Text Format (.rtf) compatible with Word, WordPad, and LibreOffice.",
    category: "pdf-to-other",
    iconName: "FileCode2",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["rtf"],
    maxFileSizeMB: 150,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist"],
    status: "fully-supported",
    seoTitle: "PDF to RTF Offline — Rich Text Format Converter",
    seoDescription:
      "Convert PDF text and basic formatting into Rich Text Format (.rtf) locally.",
    instructions: [
      "Choose your PDF file.",
      "Run conversion to build an RTF document.",
      "Download the .rtf output.",
    ],
    faqs: [
      {
        question: "Why use RTF instead of DOCX?",
        answer:
          "RTF opens universally across legacy word processors and lightweight text editors.",
      },
    ],
    relatedSlugs: ["rtf-to-pdf", "pdf-to-word", "pdf-to-txt"],
  },
  {
    slug: "pdf-to-markdown",
    name: "PDF to Markdown",
    shortTitle: "PDF to Markdown",
    description:
      "Convert PDF documents to clean Markdown (.md) with inferred headings, lists, and tables.",
    category: "pdf-to-other",
    iconName: "FileCode",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["md"],
    maxFileSizeMB: 150,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist"],
    status: "fully-supported",
    seoTitle: "PDF to Markdown Offline — Convert PDF to .md Locally",
    seoDescription:
      "Turn PDFs into clean Markdown with detected headings and lists directly in your browser.",
    instructions: [
      "Upload a PDF file.",
      "Convert to Markdown using local font-size and line heuristics.",
      "Preview or download the .md file.",
    ],
    faqs: [
      {
        question: "How are Markdown headings detected?",
        answer:
          "Font sizes larger than the document median body size are mapped to #, ##, and ### headings.",
      },
    ],
    relatedSlugs: ["pdf-to-txt", "pdf-to-html", "pdf-to-word"],
  },
  {
    slug: "pdf-to-csv",
    name: "PDF to CSV",
    shortTitle: "PDF to CSV",
    description:
      "Extract tabular rows and columns from PDFs into RFC 4180 CSV files.",
    category: "pdf-to-other",
    iconName: "Sheet",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["csv"],
    maxFileSizeMB: 150,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist"],
    status: "supported-with-limitations",
    limitations: [
      "Coordinate-based column detection works best on structured reports, invoices, and statements.",
    ],
    seoTitle: "PDF to CSV Offline — Extract PDF Tables to CSV",
    seoDescription:
      "Convert tables inside PDF files into clean CSV spreadsheets locally in your browser.",
    instructions: [
      "Upload a PDF containing tables.",
      "Convert to detect columns and rows.",
      "Download the .csv output.",
    ],
    faqs: [
      {
        question: "Are commas and quotes properly escaped?",
        answer:
          "Yes, output cells follow RFC 4180 CSV quoting rules.",
      },
    ],
    relatedSlugs: ["pdf-to-excel", "extract-tables", "csv-to-pdf"],
  },
  {
    slug: "pdf-to-pdfa",
    name: "PDF to PDF/A",
    shortTitle: "PDF to PDF/A",
    description:
      "Prepare PDFs for long-term archiving with embedded XMP PDF/A metadata and stripped non-compliant elements.",
    category: "pdf-to-other",
    iconName: "Archive",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 150,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "supported-with-limitations",
    limitations: [
      "Embeds PDF/A-1b / PDF/A-2b XMP identification metadata and flattens forms/scripts. Full ICC output-intent color-profile embedding for third-party non-embedded fonts is approximate in browser-only mode.",
    ],
    seoTitle: "PDF to PDF/A Offline — Archival PDF Preparation",
    seoDescription:
      "Add PDF/A archival XMP metadata and flatten interactive elements locally in your browser.",
    instructions: [
      "Select a PDF document.",
      "Choose PDF/A-1b or PDF/A-2b metadata conformance target.",
      "Download the archival PDF.",
    ],
    faqs: [
      {
        question: "Does PDF/A allow password encryption?",
        answer:
          "No, PDF/A forbids encryption; encrypted files must be unlocked before conversion.",
      },
    ],
    relatedSlugs: ["compress-pdf", "metadata-viewer", "pdf-to-tiff"],
  },

  // ================= MODULE D: CONVERT FILES TO PDF =================
  {
    slug: "word-to-pdf",
    name: "Word to PDF",
    shortTitle: "Word to PDF",
    description:
      "Convert DOCX Word documents into paginated PDF files directly in your browser.",
    category: "convert-to-pdf",
    popular: true,
    iconName: "FileText",
    inputFormats: ["docx"],
    acceptAttribute:
      ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    outputFormats: ["pdf"],
    maxFileSizeMB: 100,
    allowMultiple: true,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["mammoth", "@cantoo/pdf-lib"],
    status: "supported-with-limitations",
    limitations: [
      "Uses Mammoth semantic DOCX extraction paired with local HTML/Canvas/PDF pagination. Complex Word-specific features such as SmartArt, tracked changes, or exact proprietary font metrics may render slightly differently.",
    ],
    seoTitle: "Word (DOCX) to PDF Offline — Convert DOCX Locally",
    seoDescription:
      "Convert Microsoft Word (.docx) documents to PDF locally in your browser with page size and margin controls.",
    instructions: [
      "Upload one or more .docx files.",
      "Choose page size (A4, Letter, A3, A5), orientation, and margins.",
      "Convert and download your PDF.",
    ],
    faqs: [
      {
        question: "Are images and tables inside my DOCX preserved?",
        answer:
          "Yes, embedded images, headings, lists, bold/italic formatting, and tables are rendered into the PDF.",
      },
    ],
    relatedSlugs: ["pdf-to-word", "excel-to-pdf", "ppt-to-pdf"],
  },
  {
    slug: "excel-to-pdf",
    name: "Excel to PDF",
    shortTitle: "Excel to PDF",
    description:
      "Convert XLSX spreadsheets into clean paginated PDF tables preserving worksheets and values.",
    category: "convert-to-pdf",
    popular: true,
    iconName: "Table",
    inputFormats: ["xlsx"],
    acceptAttribute:
      ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    outputFormats: ["pdf"],
    maxFileSizeMB: 100,
    allowMultiple: true,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["exceljs", "@cantoo/pdf-lib"],
    status: "supported-with-limitations",
    limitations: [
      "Renders worksheets, cell values, cached formula results, column widths, and styling into PDF grids. Live Excel macros and embedded charts are not evaluated natively.",
    ],
    seoTitle: "Excel (XLSX) to PDF Offline — Convert Spreadsheets Locally",
    seoDescription:
      "Convert Excel (.xlsx) workbooks into cleanly paginated PDFs inside your browser.",
    instructions: [
      "Select an .xlsx file.",
      "Pick landscape or portrait orientation and paper size.",
      "Download the multi-page PDF.",
    ],
    faqs: [
      {
        question: "Are multiple worksheets included?",
        answer:
          "Yes, each worksheet is rendered cleanly with sheet headers.",
      },
    ],
    relatedSlugs: ["pdf-to-excel", "csv-to-pdf", "word-to-pdf"],
  },
  {
    slug: "ppt-to-pdf",
    name: "PowerPoint to PDF",
    shortTitle: "PPTX to PDF",
    description:
      "Convert PPTX slide decks into PDF handouts by parsing OOXML slides, text, and images.",
    category: "convert-to-pdf",
    iconName: "Presentation",
    inputFormats: ["pptx"],
    acceptAttribute:
      ".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation",
    outputFormats: ["pdf"],
    maxFileSizeMB: 150,
    allowMultiple: true,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["jszip", "@cantoo/pdf-lib"],
    status: "supported-with-limitations",
    limitations: [
      "Parses OOXML slide XML, text shapes, backgrounds, and embedded media directly in-browser. Complex transitions, animations, and SmartArt graphics are omitted or approximate.",
    ],
    seoTitle: "PowerPoint (PPTX) to PDF Offline — Local Presentation Converter",
    seoDescription:
      "Convert PowerPoint (.pptx) decks to PDF locally without uploading presentations.",
    instructions: [
      "Upload one or more .pptx files.",
      "Convert slides with original widescreen or 4:3 proportions.",
      "Download your PDF.",
    ],
    faqs: [
      {
        question: "Does this work with older .ppt binary files?",
        answer:
          "Browser OOXML parsing supports modern .pptx files; legacy .ppt files should be saved as .pptx first.",
      },
    ],
    relatedSlugs: ["pdf-to-pptx", "word-to-pdf", "excel-to-pdf"],
  },
  {
    slug: "jpg-to-pdf",
    name: "JPG to PDF",
    shortTitle: "JPG to PDF",
    description:
      "Combine one or many JPG/JPEG photos into a sized, printable PDF document.",
    category: "convert-to-pdf",
    popular: true,
    iconName: "Image",
    inputFormats: ["jpg", "jpeg"],
    acceptAttribute: ".jpg,.jpeg,image/jpeg",
    outputFormats: ["pdf"],
    maxFileSizeMB: 200,
    allowMultiple: true,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "JPG to PDF Offline — Combine Images to PDF Locally",
    seoDescription:
      "Turn JPG images into a PDF with custom page sizes, orientation, margins, and quality settings.",
    instructions: [
      "Drop one or more JPG images and drag to set their page order.",
      "Choose A4, Letter, A3, A5, or Fit-to-Image, plus orientation and margins.",
      "Click Convert to generate and download your PDF.",
    ],
    faqs: [
      {
        question: "Can I mix portrait and landscape photos?",
        answer:
          "Yes, choose Auto Orientation or Fit-to-Image so each page adapts cleanly.",
      },
    ],
    relatedSlugs: ["png-to-pdf", "pdf-to-jpg", "tiff-to-pdf"],
  },
  {
    slug: "png-to-pdf",
    name: "PNG to PDF",
    shortTitle: "PNG to PDF",
    description:
      "Convert lossless PNG screenshots or graphics into a multi-page PDF locally.",
    category: "convert-to-pdf",
    iconName: "FileImage",
    inputFormats: ["png"],
    acceptAttribute: ".png,image/png",
    outputFormats: ["pdf"],
    maxFileSizeMB: 200,
    allowMultiple: true,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "PNG to PDF Offline — Free Local PNG Converter",
    seoDescription:
      "Convert multiple PNG images into one PDF document completely offline in your browser.",
    instructions: [
      "Select or drag PNG images.",
      "Adjust page size, margins, and image order.",
      "Download the generated PDF.",
    ],
    faqs: [
      {
        question: "Are transparent PNG backgrounds handled cleanly?",
        answer:
          "Yes, PNG transparency composites cleanly onto white PDF pages.",
      },
    ],
    relatedSlugs: ["jpg-to-pdf", "svg-to-pdf", "pdf-to-png"],
  },
  {
    slug: "svg-to-pdf",
    name: "SVG to PDF",
    shortTitle: "SVG to PDF",
    description:
      "Convert SVG vector graphics into crisp high-DPI PDF pages right in your browser.",
    category: "convert-to-pdf",
    iconName: "Shapes",
    inputFormats: ["svg"],
    acceptAttribute: ".svg,image/svg+xml",
    outputFormats: ["pdf"],
    maxFileSizeMB: 50,
    allowMultiple: true,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "SVG to PDF Offline — Convert SVG Graphics to PDF",
    seoDescription:
      "Convert SVG vector illustrations to crisp PDF pages locally without server uploads.",
    instructions: [
      "Upload one or more .svg files.",
      "Select paper size and rendering DPI.",
      "Generate and download your PDF.",
    ],
    faqs: [
      {
        question: "Are external scripts inside SVGs executed?",
        answer:
          "No, SVGs are sanitized and rendered safely without executing embedded scripts.",
      },
    ],
    relatedSlugs: ["png-to-pdf", "jpg-to-pdf", "html-to-pdf"],
  },
  {
    slug: "tiff-to-pdf",
    name: "TIFF to PDF",
    shortTitle: "TIFF to PDF",
    description:
      "Convert single or multi-page TIFF scans into universally viewable PDFs.",
    category: "convert-to-pdf",
    iconName: "Layers",
    inputFormats: ["tif", "tiff"],
    acceptAttribute: ".tif,.tiff,image/tiff",
    outputFormats: ["pdf"],
    maxFileSizeMB: 200,
    allowMultiple: true,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["utif", "@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "TIFF to PDF Offline — Multi-Page TIFF to PDF Converter",
    seoDescription:
      "Convert multi-page TIFF documents to PDF locally in your browser.",
    instructions: [
      "Select one or more .tif / .tiff files.",
      "Configure page size and orientation.",
      "Download the combined PDF.",
    ],
    faqs: [
      {
        question: "Does it convert all pages inside a multi-page TIFF?",
        answer:
          "Yes, every IFD frame inside each TIFF is converted into a PDF page.",
      },
    ],
    relatedSlugs: ["pdf-to-tiff", "jpg-to-pdf", "ocr-pdf"],
  },
  {
    slug: "txt-to-pdf",
    name: "TXT to PDF",
    shortTitle: "TXT to PDF",
    description:
      "Convert plain text files into cleanly wrapped, paginated PDF documents.",
    category: "convert-to-pdf",
    iconName: "FileText",
    inputFormats: ["txt", "md"],
    acceptAttribute: ".txt,.md,text/plain,text/markdown",
    outputFormats: ["pdf"],
    maxFileSizeMB: 50,
    allowMultiple: true,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "TXT to PDF Offline — Plain Text to PDF Generator",
    seoDescription:
      "Turn .txt files into formatted PDF pages with custom margins and page sizes locally.",
    instructions: [
      "Upload one or more .txt files.",
      "Pick font size, margins, and paper format.",
      "Download the PDF.",
    ],
    faqs: [
      {
        question: "How are long lines handled?",
        answer:
          "Lines automatically word-wrap to fit within your selected page width and margins.",
      },
    ],
    relatedSlugs: ["pdf-to-txt", "html-to-pdf", "rtf-to-pdf"],
  },
  {
    slug: "csv-to-pdf",
    name: "CSV to PDF",
    shortTitle: "CSV to PDF",
    description:
      "Format CSV datasets into readable, multi-page PDF tables with automatic column sizing.",
    category: "convert-to-pdf",
    iconName: "Sheet",
    inputFormats: ["csv"],
    acceptAttribute: ".csv,text/csv",
    outputFormats: ["pdf"],
    maxFileSizeMB: 50,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["exceljs", "@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "CSV to PDF Offline — Paginated Table Generator",
    seoDescription:
      "Convert CSV files into cleanly formatted PDF tables directly in your browser.",
    instructions: [
      "Select a .csv file.",
      "Choose landscape or portrait layout and paper size.",
      "Download the generated PDF table.",
    ],
    faqs: [
      {
        question: "Does it repeat table headers or paginate long CSVs?",
        answer:
          "Yes, long CSV datasets split cleanly across pages with header rows repeated.",
      },
    ],
    relatedSlugs: ["excel-to-pdf", "pdf-to-csv", "txt-to-pdf"],
  },
  {
    slug: "html-to-pdf",
    name: "HTML to PDF",
    shortTitle: "HTML to PDF",
    description:
      "Render local HTML files safely into clean paginated PDF documents without external requests.",
    category: "convert-to-pdf",
    iconName: "Code",
    inputFormats: ["html", "htm"],
    acceptAttribute: ".html,.htm,text/html",
    outputFormats: ["pdf"],
    maxFileSizeMB: 50,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "supported-with-limitations",
    limitations: [
      "Scripts are stripped for security before rendering; external network stylesheets/images may not load when offline.",
    ],
    seoTitle: "HTML to PDF Offline — Safe Local HTML Converter",
    seoDescription:
      "Convert HTML files into paginated PDFs locally inside a sanitized browser sandbox.",
    instructions: [
      "Upload an .html or .htm file.",
      "Pick page size and margins.",
      "Download the converted PDF.",
    ],
    faqs: [
      {
        question: "Are embedded JavaScript tags executed?",
        answer:
          "No, active scripts and event handlers are stripped before rendering.",
      },
    ],
    relatedSlugs: ["pdf-to-html", "word-to-pdf", "txt-to-pdf"],
  },
  {
    slug: "rtf-to-pdf",
    name: "RTF to PDF",
    shortTitle: "RTF to PDF",
    description:
      "Convert Rich Text Format (.rtf) files into paginated PDF documents locally.",
    category: "convert-to-pdf",
    iconName: "FileCode2",
    inputFormats: ["rtf"],
    acceptAttribute: ".rtf,application/rtf,text/rtf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 50,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "supported-with-limitations",
    limitations: [
      "Supports core RTF paragraphs, bold/italic styling, and font sizing; complex embedded OLE objects are skipped.",
    ],
    seoTitle: "RTF to PDF Offline — Convert Rich Text to PDF",
    seoDescription:
      "Convert .rtf documents to PDF in your browser without external servers.",
    instructions: [
      "Upload an .rtf document.",
      "Select paper size and margins.",
      "Download the generated PDF.",
    ],
    faqs: [
      {
        question: "Does it preserve bold and italic styles?",
        answer:
          "Yes, standard RTF character formatting controls are mapped to PDF fonts.",
      },
    ],
    relatedSlugs: ["pdf-to-rtf", "word-to-pdf", "txt-to-pdf"],
  },
  {
    slug: "epub-to-pdf",
    name: "EPUB to PDF",
    shortTitle: "EPUB to PDF",
    description:
      "Convert DRM-free EPUB eBooks into cleanly paginated PDF reading copies.",
    category: "convert-to-pdf",
    iconName: "BookOpen",
    inputFormats: ["epub"],
    acceptAttribute: ".epub,application/epub+zip",
    outputFormats: ["pdf"],
    maxFileSizeMB: 100,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["jszip", "@cantoo/pdf-lib"],
    status: "supported-with-limitations",
    limitations: [
      "Supports unencrypted (DRM-free) EPUB 2/3 archives. Complex CSS layout rules are simplified into readable book typography.",
    ],
    seoTitle: "EPUB to PDF Offline — Convert DRM-Free eBooks Locally",
    seoDescription:
      "Convert EPUB eBooks to PDF locally in your browser with customizable page size and margins.",
    instructions: [
      "Select a DRM-free .epub file.",
      "Wait for chapters to be parsed in spine reading order.",
      "Download your readable PDF.",
    ],
    faqs: [
      {
        question: "Can it convert DRM-protected EPUBs?",
        answer:
          "No, DRM-protected eBooks cannot be decrypted or converted.",
      },
    ],
    relatedSlugs: ["html-to-pdf", "txt-to-pdf", "word-to-pdf"],
  },

  // ================= MODULE E: EDIT PDF =================
  {
    slug: "edit-pdf",
    name: "Edit PDF",
    shortTitle: "Edit PDF",
    description:
      "Interactive PDF workspace to add text, images, highlights, drawings, shapes, arrows, comments, and signatures.",
    category: "edit-pdf",
    popular: true,
    iconName: "PenTool",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 200,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist", "@cantoo/pdf-lib"],
    status: "supported-with-limitations",
    limitations: [
      "Supports overlaying new text, images, annotations, shapes, arrows, comments, and visual signatures with full Undo/Redo. Does not falsely claim reflow editing of existing embedded PDF text streams (use Redact + Add Text to replace existing text).",
      "Drawn/uploaded signatures are visual signature appearances, not certificate-backed cryptographic PKCS#7 digital signatures.",
    ],
    seoTitle: "Edit PDF Online & Offline — Annotate, Draw, Sign & Add Text",
    seoDescription:
      "Interactive browser PDF editor with zoom, undo/redo, text placement, images, highlights, shapes, arrows, and visual signatures.",
    instructions: [
      "Load your PDF into the interactive canvas editor.",
      "Use the toolbar to add text, highlights, underline, strikethrough, freehand ink, shapes, arrows, comments, images, or signatures.",
      "Click Export Edited PDF to burn annotations cleanly into your file.",
    ],
    faqs: [
      {
        question: "What is the difference between a visual signature and a digital signature?",
        answer:
          "A visual signature places your handwritten or uploaded signature image onto the page. A cryptographic digital signature requires an X.509 certificate.",
      },
    ],
    relatedSlugs: ["redact-pdf", "add-watermark", "pdf-forms"],
  },
  {
    slug: "add-page-numbers",
    name: "Add Page Numbers",
    shortTitle: "Page Numbers",
    description:
      "Stamp customizable page numbers (e.g. Page 1 of 10) in any header or footer position.",
    category: "edit-pdf",
    iconName: "Hash",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 250,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "Add Page Numbers to PDF Offline — Custom PDF Numbering",
    seoDescription:
      "Add formatted page numbers to PDF documents locally with position, font size, and starting number options.",
    instructions: [
      "Upload a PDF file.",
      "Choose position (e.g. Bottom Center, Bottom Right), format, and starting page.",
      "Download the numbered PDF.",
    ],
    faqs: [
      {
        question: "Can I skip the cover page when numbering?",
        answer:
          "Yes, set the starting page number and skip-first-page option.",
      },
    ],
    relatedSlugs: ["headers-footers", "add-watermark", "merge-pdf"],
  },
  {
    slug: "add-watermark",
    name: "Add Watermark to PDF",
    shortTitle: "Add Watermark",
    description:
      "Apply text or image watermarks across PDF pages with custom opacity, rotation, and scale.",
    category: "edit-pdf",
    popular: true,
    iconName: "Stamp",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 250,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "Add Watermark to PDF Offline — Text & Image Watermarks",
    seoDescription:
      "Stamp custom diagonal text or logo watermarks onto PDF files locally in your browser.",
    instructions: [
      "Upload your PDF document.",
      "Enter watermark text (or select a PNG/JPG logo) and adjust opacity, angle, and size.",
      "Apply and download the watermarked PDF.",
    ],
    faqs: [
      {
        question: "Can I control watermark transparency?",
        answer:
          "Yes, adjust opacity anywhere from 10% subtle background to 100% solid.",
      },
    ],
    relatedSlugs: ["headers-footers", "add-page-numbers", "protect-pdf"],
  },
  {
    slug: "headers-footers",
    name: "Add Headers & Footers",
    shortTitle: "Headers & Footers",
    description:
      "Insert consistent left, center, and right header or footer text across your PDF.",
    category: "edit-pdf",
    iconName: "PanelTop",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 250,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "Add PDF Headers and Footers Offline",
    seoDescription:
      "Add custom document headers and footers with optional page numbers locally.",
    instructions: [
      "Select your PDF.",
      "Fill in header and/or footer text for left, center, or right slots.",
      "Generate and download.",
    ],
    faqs: [
      {
        question: "Can headers include dynamic variables like page number or date?",
        answer:
          "Yes, use {{page}} and {{pages}} tokens inside your header or footer text.",
      },
    ],
    relatedSlugs: ["add-page-numbers", "add-watermark", "edit-pdf"],
  },
  {
    slug: "pdf-forms",
    name: "Fill & Create PDF Forms",
    shortTitle: "PDF Forms",
    description:
      "Fill existing AcroForm PDF fields or add new interactive text fields and checkboxes.",
    category: "edit-pdf",
    iconName: "CheckSquare",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 150,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "Fill and Create PDF Forms Offline — Private AcroForm Editor",
    seoDescription:
      "Fill interactive PDF form fields or add fillable text boxes and checkboxes locally.",
    instructions: [
      "Upload a PDF form (or any PDF to add new fields).",
      "Fill detected form inputs or define new fillable fields.",
      "Save either an editable or flattened PDF.",
    ],
    faqs: [
      {
        question: "Should I flatten my completed form?",
        answer:
          "Flattening burns form values into the page so recipients cannot accidentally edit them.",
      },
    ],
    relatedSlugs: ["edit-pdf", "protect-pdf", "redact-pdf"],
  },
  {
    slug: "redact-pdf",
    name: "Redact PDF Permanently",
    shortTitle: "Redact PDF",
    description:
      "Permanently destroy underlying text and graphics in selected rectangular areas.",
    category: "security",
    iconName: "EyeOff",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 150,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist", "@cantoo/pdf-lib"],
    status: "supported-with-limitations",
    limitations: [
      "Affected pages are rasterized at high DPI with the redacted region permanently painted out before rebuilding the page, guaranteeing zero recoverable text or vector paths underneath.",
    ],
    seoTitle: "Permanent PDF Redaction Offline — Truly Remove Sensitive Data",
    seoDescription:
      "Permanently redact confidential text and images from PDFs locally without leaving recoverable text behind.",
    instructions: [
      "Open your PDF in the redaction canvas.",
      "Draw redaction boxes over sensitive names, SSNs, or figures.",
      "Apply Redaction to permanently scrub those areas and download.",
    ],
    faqs: [
      {
        question: "Is this just a black rectangle drawn on top of text?",
        answer:
          "No. A black overlay alone can be copied or deleted. Our redaction tool destroys underlying text/vector layers on affected pages so nothing can be recovered.",
      },
    ],
    relatedSlugs: ["remove-metadata", "protect-pdf", "edit-pdf"],
  },

  // ================= MODULE F: OCR & TEXT EXTRACTION =================
  {
    slug: "ocr-pdf",
    name: "OCR PDF & Searchable PDF",
    shortTitle: "OCR PDF",
    description:
      "Run offline OCR on scanned PDFs in English, Hindi, Telugu, Tamil, Kannada, Malayalam & more.",
    category: "ocr-extract",
    popular: true,
    iconName: "ScanText",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf", "txt"],
    maxFileSizeMB: 150,
    allowMultiple: false,
    browserCompatibility: "All modern browsers with WebAssembly",
    offlineCompatible: false,
    offlineNote:
      "Works offline once the selected Tesseract language pack is cached in the Offline Resource Manager.",
    engineDependencies: ["tesseract.js", "pdfjs-dist", "@cantoo/pdf-lib"],
    status: "supported-with-limitations",
    seoTitle: "OCR PDF Offline — Make Scanned PDFs Searchable Locally",
    seoDescription:
      "Convert scanned PDFs into searchable PDFs and plain text using client-side Tesseract OCR.",
    instructions: [
      "Select a scanned PDF file.",
      "Pick one or more OCR languages (English, Hindi, Telugu, Tamil, Kannada, Malayalam, etc.).",
      "Download either a searchable PDF with an invisible text layer or extracted TXT.",
    ],
    faqs: [
      {
        question: "Can OCR run in airplane mode?",
        answer:
          "Yes, after caching your desired language packs in the Offline Resource Manager.",
      },
    ],
    relatedSlugs: ["image-to-text", "extract-text", "pdf-to-word"],
  },
  {
    slug: "image-to-text",
    name: "Image to Text (Batch OCR)",
    shortTitle: "Image to Text",
    description:
      "Extract text from JPG, PNG, WebP, or TIFF screenshots and photos with confidence scores.",
    category: "ocr-extract",
    iconName: "FileSearch",
    inputFormats: ["jpg", "jpeg", "png", "webp", "tiff", "tif"],
    acceptAttribute: ".jpg,.jpeg,.png,.webp,.tif,.tiff,image/*",
    outputFormats: ["txt"],
    maxFileSizeMB: 100,
    allowMultiple: true,
    browserCompatibility: "All modern browsers with WebAssembly",
    offlineCompatible: false,
    offlineNote: "Requires cached language pack for offline execution.",
    engineDependencies: ["tesseract.js", "utif"],
    status: "supported-with-limitations",
    seoTitle: "Image to Text OCR Offline — Batch Extract Text from Images",
    seoDescription:
      "Recognize and copy text from multiple photos or screenshots directly in your browser.",
    instructions: [
      "Upload one or multiple images.",
      "Select the language matching your document.",
      "Copy recognized text or download as TXT.",
    ],
    faqs: [
      {
        question: "Which Indic languages are supported?",
        answer:
          "English, Hindi, Telugu, Tamil, Kannada, Malayalam, and additional Tesseract language packs.",
      },
    ],
    relatedSlugs: ["ocr-pdf", "extract-text", "jpg-to-pdf"],
  },
  {
    slug: "extract-text",
    name: "Extract Text from PDF",
    shortTitle: "Extract Text",
    description:
      "Pull all embedded text from PDF pages in reading order with page markers.",
    category: "ocr-extract",
    iconName: "AlignLeft",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["txt"],
    maxFileSizeMB: 200,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist"],
    status: "fully-supported",
    seoTitle: "Extract Text from PDF Offline — Instant Local Reader",
    seoDescription:
      "Extract selectable text from PDF documents instantly inside your browser.",
    instructions: [
      "Drop a PDF file.",
      "Inspect extracted text per page.",
      "Copy or download as .txt.",
    ],
    faqs: [
      {
        question: "What if no text is found?",
        answer:
          "The file is likely a scanned image PDF; switch to OCR PDF to recognize text visually.",
      },
    ],
    relatedSlugs: ["ocr-pdf", "pdf-to-txt", "extract-tables"],
  },
  {
    slug: "extract-images",
    name: "Extract Images from PDF",
    shortTitle: "Extract Images",
    description:
      "Extract embedded photographs and raster graphics from inside a PDF file.",
    category: "ocr-extract",
    iconName: "Images",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["png", "zip"],
    maxFileSizeMB: 200,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist", "jszip"],
    status: "fully-supported",
    seoTitle: "Extract Embedded Images from PDF Offline",
    seoDescription:
      "Pull embedded pictures and raster graphics out of PDF files locally and download as PNGs or ZIP.",
    instructions: [
      "Upload a PDF containing photos or diagrams.",
      "Wait for PDF operator inspection to extract embedded images.",
      "Download individual images or a ZIP bundle.",
    ],
    faqs: [
      {
        question: "Does this extract vector drawings?",
        answer:
          "This extracts embedded raster image objects; to convert full pages including vectors, use PDF to PNG.",
      },
    ],
    relatedSlugs: ["pdf-to-png", "pdf-to-jpg", "optimize-pdf-images"],
  },
  {
    slug: "extract-tables",
    name: "Extract Tables from PDF",
    shortTitle: "Extract Tables",
    description:
      "Detect and extract structured tables from PDFs into CSV or XLSX formats.",
    category: "ocr-extract",
    iconName: "TableProperties",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["xlsx", "csv"],
    maxFileSizeMB: 150,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist", "exceljs"],
    status: "supported-with-limitations",
    seoTitle: "Extract Tables from PDF Offline — Export to XLSX or CSV",
    seoDescription:
      "Detect structured PDF tables locally and save them as Excel or CSV.",
    instructions: [
      "Upload a PDF with tabular data.",
      "Choose CSV or XLSX export format.",
      "Download extracted tables.",
    ],
    faqs: [
      {
        question: "How are table columns detected?",
        answer:
          "Text runs on each page are clustered by baseline Y coordinates and aligned X column gutters.",
      },
    ],
    relatedSlugs: ["pdf-to-excel", "pdf-to-csv", "extract-text"],
  },

  // ================= MODULE G: PDF SECURITY =================
  {
    slug: "protect-pdf",
    name: "Protect PDF with Password",
    shortTitle: "Protect PDF",
    description:
      "Encrypt PDFs locally with user & owner passwords and granular print/copy permissions.",
    category: "security",
    popular: true,
    iconName: "Lock",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 200,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "Password Protect PDF Offline — Client-Side PDF Encryption",
    seoDescription:
      "Encrypt your PDF with a password right in your browser. Passwords are never transmitted or logged.",
    instructions: [
      "Select a PDF file.",
      "Enter a strong password (and optional owner permissions).",
      "Encrypt locally and download your protected PDF.",
    ],
    faqs: [
      {
        question: "Is my password ever sent or stored?",
        answer:
          "Never. Encryption occurs 100% in your browser memory and passwords are never logged or transmitted.",
      },
    ],
    relatedSlugs: ["unlock-pdf", "security-inspector", "redact-pdf"],
  },
  {
    slug: "unlock-pdf",
    name: "Unlock PDF",
    shortTitle: "Unlock PDF",
    description:
      "Decrypt a password-protected PDF using your authorized password for easier printing or editing.",
    category: "security",
    iconName: "Unlock",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 200,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "supported-with-limitations",
    limitations: [
      "Only decrypts PDFs when you provide the valid authorized password. Password cracking or bypassing unknown encryption is strictly unsupported.",
    ],
    seoTitle: "Unlock PDF with Password Offline — Authorized PDF Decryption",
    seoDescription:
      "Remove password protection from your own PDF documents using the authorized password locally.",
    instructions: [
      "Upload your encrypted PDF.",
      "Enter the document's authorized password.",
      "Save an unencrypted copy locally.",
    ],
    faqs: [
      {
        question: "Can this tool unlock a PDF if I forgot the password?",
        answer:
          "No. We never crack or bypass encryption; you must supply the valid password.",
      },
    ],
    relatedSlugs: ["protect-pdf", "security-inspector", "remove-metadata"],
  },
  {
    slug: "remove-metadata",
    name: "Remove PDF Metadata",
    shortTitle: "Remove Metadata",
    description:
      "Strip author, creator, producer, creation dates, and hidden XMP metadata from PDFs.",
    category: "security",
    iconName: "ShieldCheck",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["pdf"],
    maxFileSizeMB: 250,
    allowMultiple: true,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "Remove PDF Metadata Offline — Clean Hidden PDF Properties",
    seoDescription:
      "Scrub author names, software fingerprints, and XMP metadata from PDFs before sharing.",
    instructions: [
      "Drop one or more PDFs.",
      "Click Remove Metadata to clear Info dictionary and XMP streams.",
      "Download the sanitized PDF.",
    ],
    faqs: [
      {
        question: "Which metadata fields are removed?",
        answer:
          "Title, Author, Subject, Keywords, Creator, Producer, CreationDate, ModDate, and embedded XMP Metadata streams.",
      },
    ],
    relatedSlugs: ["metadata-viewer", "redact-pdf", "protect-pdf"],
  },
  {
    slug: "security-inspector",
    name: "PDF Security Inspector",
    shortTitle: "Security Inspector",
    description:
      "Audit PDF encryption status, permission restrictions, and metadata properties locally.",
    category: "security",
    iconName: "ShieldAlert",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["json"],
    maxFileSizeMB: 200,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist", "@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "PDF Security & Encryption Inspector — Audit PDF Locally",
    seoDescription:
      "Check whether a PDF is encrypted, inspect its permission flags, and review hidden metadata offline.",
    instructions: [
      "Upload any PDF.",
      "Inspect encryption status, page count, PDF version, and permissions.",
      "Export a JSON audit report if desired.",
    ],
    faqs: [
      {
        question: "Can it inspect an encrypted PDF without unlocking it?",
        answer:
          "Yes, it detects encryption presence and prompts for an optional password if you wish to inspect inner permissions.",
      },
    ],
    relatedSlugs: ["metadata-viewer", "protect-pdf", "unlock-pdf"],
  },

  // ================= MODULE H: ADDITIONAL TOOLS =================
  {
    slug: "metadata-viewer",
    name: "Document Metadata & Info Viewer",
    shortTitle: "Metadata Viewer",
    description:
      "Inspect page count, page dimensions, PDF version, fonts, file size, and metadata properties.",
    category: "additional",
    iconName: "Info",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["json"],
    maxFileSizeMB: 250,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist", "@cantoo/pdf-lib"],
    status: "fully-supported",
    seoTitle: "PDF Metadata & Page Info Checker — Inspect PDF Offline",
    seoDescription:
      "View PDF page count, page dimensions, embedded metadata, and document properties locally.",
    instructions: [
      "Drop a PDF file.",
      "Review all detected metadata, page sizes, and technical properties.",
      "Download metadata as JSON or jump to Remove Metadata.",
    ],
    faqs: [
      {
        question: "Does it show per-page dimensions?",
        answer:
          "Yes, it reports exact width and height in points, millimeters, and inches.",
      },
    ],
    relatedSlugs: ["remove-metadata", "security-inspector", "extract-text"],
  },
  {
    slug: "scan-to-pdf",
    name: "Camera PDF Scanner",
    shortTitle: "Camera Scanner",
    description:
      "Capture document pages directly from your webcam or mobile camera and save as PDF.",
    category: "additional",
    iconName: "Camera",
    inputFormats: ["jpg", "png"],
    acceptAttribute: "image/*",
    outputFormats: ["pdf"],
    maxFileSizeMB: 150,
    allowMultiple: true,
    browserCompatibility: "Browsers supporting MediaDevices getUserMedia",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib"],
    status: "supported-with-limitations",
    limitations: [
      "Requires camera permission from your browser. You can also capture or upload images directly as fallback.",
    ],
    seoTitle: "Scan Documents to PDF Offline Using Device Camera",
    seoDescription:
      "Capture multi-page document scans from your device camera and convert them to PDF locally.",
    instructions: [
      "Enable camera access or capture photos on mobile.",
      "Snap one or more document pages with optional grayscale/contrast enhancement.",
      "Compile all captures into a single PDF.",
    ],
    faqs: [
      {
        question: "Are camera frames stored or transmitted?",
        answer:
          "No, frames are captured to local canvas memory and immediately converted into your PDF.",
      },
    ],
    relatedSlugs: ["jpg-to-pdf", "ocr-pdf", "compress-pdf"],
  },
  {
    slug: "batch-convert",
    name: "Batch Process Documents",
    shortTitle: "Batch Processing",
    description:
      "Queue up to 30 PDFs or images for local batch conversion, compression, or metadata cleanup with ZIP export.",
    category: "additional",
    iconName: "Layers3",
    inputFormats: ["pdf", "jpg", "jpeg", "png"],
    acceptAttribute: ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png",
    outputFormats: ["pdf", "jpg", "png", "zip"],
    maxFileSizeMB: 200,
    allowMultiple: true,
    maxFiles: 30,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["@cantoo/pdf-lib", "pdfjs-dist", "jszip"],
    status: "fully-supported",
    seoTitle: "Batch PDF & Image Converter Offline — Local Queue Processor",
    seoDescription:
      "Process multiple PDFs or images in a controlled local queue with retry, cancel, and ZIP packaging.",
    instructions: [
      "Add multiple files to the batch queue.",
      "Select the batch action (Compress PDF, Remove Metadata, PDF to JPG, Images to PDF).",
      "Monitor per-file progress and download everything as one ZIP.",
    ],
    faqs: [
      {
        question: "Why is there a batch file cap?",
        answer:
          "Capping queues at 30 files / 500 MB protects browser tab memory from crashing on mobile devices.",
      },
    ],
    relatedSlugs: ["compress-pdf", "merge-pdf", "pdf-to-jpg"],
  },
  {
    slug: "summarize-pdf",
    name: "Summarize PDF (Local)",
    shortTitle: "Summarize PDF",
    description:
      "Generate a local extractive key-sentence summary from text-based PDFs without cloud AI.",
    category: "additional",
    iconName: "Sparkles",
    inputFormats: ["pdf"],
    acceptAttribute: ".pdf,application/pdf",
    outputFormats: ["txt", "md"],
    maxFileSizeMB: 100,
    allowMultiple: false,
    browserCompatibility: "All modern browsers",
    offlineCompatible: true,
    engineDependencies: ["pdfjs-dist"],
    status: "supported-with-limitations",
    limitations: [
      "Generative cloud AI is strictly disabled to protect privacy. Uses deterministic local extractive sentence-ranking; neural abstractive summarization is marked unavailable unless an on-device browser model is present.",
    ],
    seoTitle: "Summarize PDF Locally — Privacy-Safe Extractive PDF Summary",
    seoDescription:
      "Extract key points and sentence summaries from PDFs offline without sending text to external AI APIs.",
    instructions: [
      "Upload a text-based PDF.",
      "Choose target summary length (Short, Medium, Detailed).",
      "Review key extracted sentences and download as Markdown or TXT.",
    ],
    faqs: [
      {
        question: "Does this send my PDF to OpenAI or external AI servers?",
        answer:
          "Never. All summarization runs locally in your browser using extractive scoring.",
      },
    ],
    relatedSlugs: ["extract-text", "pdf-to-markdown", "translate-pdf"],
  },
  {
    slug: "translate-pdf",
    name: "Translate Document Text (Local Gate)",
    shortTitle: "Translate PDF",
    description:
      "Checks for on-device browser translation APIs (Chrome Translator API) without sending files to external servers.",
    category: "additional",
    iconName: "Languages",
    inputFormats: ["pdf", "txt"],
    acceptAttribute: ".pdf,.txt,application/pdf,text/plain",
    outputFormats: ["txt"],
    maxFileSizeMB: 50,
    allowMultiple: false,
    browserCompatibility: "Requires browser on-device Translator API when available",
    offlineCompatible: false,
    engineDependencies: ["pdfjs-dist"],
    status: "supported-with-limitations",
    limitations: [
      "External translation APIs are prohibited for document privacy. If your browser does not expose an on-device local translation model (e.g. window.Translator / self.translation), this tool explicitly marks local neural translation as unavailable.",
    ],
    seoTitle: "Translate PDF Locally — On-Device Privacy-First Translation",
    seoDescription:
      "Translate extracted document text strictly using local browser translation models when available.",
    instructions: [
      "Upload a PDF or TXT file.",
      "The tool checks if your browser provides an on-device local Translator model.",
      "If available, select target language and translate locally.",
    ],
    faqs: [
      {
        question: "Why might translation show as unavailable in my browser?",
        answer:
          "To guarantee your files are never sent to external servers, this platform refuses cloud translation APIs and relies solely on local browser models.",
      },
    ],
    relatedSlugs: ["summarize-pdf", "extract-text", "ocr-pdf"],
  },
];

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return TOOLS_REGISTRY.find((t) => t.slug === slug);
}

export function getToolsByCategory(
  category: ToolCategoryId
): ToolDefinition[] {
  return TOOLS_REGISTRY.filter((t) => t.category === category);
}

export function getPopularTools(): ToolDefinition[] {
  return TOOLS_REGISTRY.filter((t) => t.popular);
}
