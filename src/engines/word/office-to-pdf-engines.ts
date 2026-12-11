import type { DocumentEngine } from "@/types/engine";
import {
  assertSafeZipMetrics,
  sanitizeFilename,
  withExtension,
} from "@/lib/file-validation";
import { readFileAsUint8Array } from "../pdf/pdf-shared";
import {
  typesetBlocksToPdf,
  type LayoutBlock,
  type TypesetOptions,
} from "../pdf/pdf-typesetter";
import { parseHtmlToLayoutBlocks } from "./html-block-parser";

export const wordToPdfEngine: DocumentEngine<TypesetOptions> = {
  id: "word-to-pdf",
  async validateInput(files) {
    if (!files.length) throw new Error("Select a .docx Word document.");
    for (const f of files) {
      if (!f.name.toLowerCase().endsWith(".docx")) {
        throw new Error(
          `"${sanitizeFilename(f.name)}" is not a .docx Word file.`
        );
      }
    }
  },
  async process(files, options, ctx) {
    const started = performance.now();
    const mammoth = await import("mammoth");
    const outFiles = [];
    let totalOrig = 0;
    let totalProc = 0;
    let totalPages = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      totalOrig += file.size;
      ctx.onProgress({
        stage: "PROCESSING",
        percent: 30 + Math.round(((i + 0.5) / files.length) * 55),
        message: `Converting "${file.name}" to PDF...`,
      });

      const arrayBuffer = await file.arrayBuffer();
      const mammothInput =
        typeof window === "undefined" && typeof Buffer !== "undefined"
          ? { buffer: Buffer.from(arrayBuffer) }
          : { arrayBuffer };
      const result = await mammoth.convertToHtml(mammothInput);
      const blocks = parseHtmlToLayoutBlocks(result.value);
      if (blocks.length === 0) {
        blocks.push({ kind: "paragraph", text: "(Empty Word document)" });
      }

      const { bytes, pageCount } = await typesetBlocksToPdf(blocks, options);
      totalProc += bytes.byteLength;
      totalPages += pageCount;
      outFiles.push({
        name: withExtension(file.name, ".pdf"),
        mimeType: "application/pdf",
        bytes,
        pageCount,
      });
    }

    return {
      files: outFiles,
      summary: `Converted ${files.length} Word document(s) into ${totalPages} PDF page(s).`,
      warnings: [
        "Client-side DOCX conversion preserves headings, paragraphs, lists, tables, and embedded images. Proprietary Word-only elements (SmartArt, macros, exact desktop font metrics) may vary.",
      ],
      stats: {
        originalBytes: totalOrig,
        processedBytes: totalProc,
        durationMs: performance.now() - started,
        pagesProcessed: totalPages,
      },
    };
  },
};

export const txtToPdfEngine: DocumentEngine<TypesetOptions> = {
  id: "txt-to-pdf",
  async validateInput(files) {
    if (!files.length) throw new Error("Select at least one .txt or .md file.");
  },
  async process(files, options, ctx) {
    const started = performance.now();
    const outFiles = [];
    let totalOrig = 0;
    let totalProc = 0;
    let totalPages = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      totalOrig += file.size;
      ctx.onProgress({
        stage: "PROCESSING",
        percent: 30 + Math.round(((i + 1) / files.length) * 55),
        message: `Paginating "${file.name}"...`,
      });

      const text = await file.text();
      const blocks: LayoutBlock[] = text
        .replace(/\r\n/g, "\n")
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => {
          if (p.startsWith("# ")) {
            return { kind: "heading", level: 1, text: p.slice(2).trim() };
          }
          if (p.startsWith("## ")) {
            return { kind: "heading", level: 2, text: p.slice(3).trim() };
          }
          return { kind: "paragraph", text: p };
        });

      if (blocks.length === 0) {
        blocks.push({ kind: "paragraph", text: " " });
      }

      const { bytes, pageCount } = await typesetBlocksToPdf(blocks, options);
      totalProc += bytes.byteLength;
      totalPages += pageCount;
      outFiles.push({
        name: withExtension(file.name, ".pdf"),
        mimeType: "application/pdf",
        bytes,
        pageCount,
      });
    }

    return {
      files: outFiles,
      summary: `Generated ${totalPages} PDF page(s) from ${files.length} text file(s).`,
      stats: {
        originalBytes: totalOrig,
        processedBytes: totalProc,
        durationMs: performance.now() - started,
        pagesProcessed: totalPages,
      },
    };
  },
};

export const htmlToPdfEngine: DocumentEngine<TypesetOptions> = {
  id: "html-to-pdf",
  async validateInput(files) {
    if (!files.length) throw new Error("Select an .html or .htm file.");
  },
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    ctx.onProgress({
      stage: "PROCESSING",
      percent: 55,
      message: `Sanitizing & rendering "${file.name}"...`,
    });

    const html = await file.text();
    const blocks = parseHtmlToLayoutBlocks(html);
    if (blocks.length === 0) {
      blocks.push({ kind: "paragraph", text: "(No readable HTML content found)" });
    }

    const { bytes, pageCount } = await typesetBlocksToPdf(blocks, options);
    return {
      files: [
        {
          name: withExtension(file.name, ".pdf"),
          mimeType: "application/pdf",
          bytes,
          pageCount,
        },
      ],
      summary: `Converted HTML into ${pageCount} PDF page(s) locally.`,
      stats: {
        originalBytes: file.size,
        processedBytes: bytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: pageCount,
      },
    };
  },
};

function parseRtfToBlocks(rtf: string): LayoutBlock[] {
  const blocks: LayoutBlock[] = [];
  let skipGroupDepth = 0;
  let depth = 0;
  let currentText = "";
  let bold = false;
  let italic = false;
  let ucCount = 1;
  let skipNextChars = 0;

  const flushParagraph = () => {
    const t = currentText.replace(/[ \t]+/g, " ").trim();
    if (t) {
      blocks.push({ kind: "paragraph", text: t, bold, italic });
    }
    currentText = "";
  };

  let i = 0;
  while (i < rtf.length) {
    const ch = rtf[i];
    if (ch === "{") {
      depth++;
      // Skip non-body RTF groups
      const ahead = rtf.slice(i + 1, i + 20);
      if (
        skipGroupDepth === 0 &&
        /^\\(fonttbl|colortbl|stylesheet|info|pict|object|header|footer|\*\\)/.test(
          ahead
        )
      ) {
        skipGroupDepth = depth;
      }
      i++;
    } else if (ch === "}") {
      if (skipGroupDepth === depth) skipGroupDepth = 0;
      depth = Math.max(0, depth - 1);
      i++;
    } else if (skipGroupDepth > 0) {
      i++;
    } else if (ch === "\\") {
      const next = rtf[i + 1];
      if (next === "\\" || next === "{" || next === "}") {
        currentText += next;
        i += 2;
      } else if (next === "'") {
        const hex = rtf.slice(i + 2, i + 4);
        const code = Number.parseInt(hex, 16);
        if (!Number.isNaN(code)) currentText += String.fromCharCode(code);
        i += 4;
      } else if (next === "~") {
        currentText += " ";
        i += 2;
      } else {
        const match = rtf.slice(i + 1).match(/^([a-zA-Z]+)(-?\d+)? ?/);
        if (match) {
          const word = match[1];
          const param = match[2];
          if (word === "par" || word === "line") {
            flushParagraph();
          } else if (word === "tab") {
            currentText += "    ";
          } else if (word === "b") {
            bold = param !== "0";
          } else if (word === "i") {
            italic = param !== "0";
          } else if (word === "uc" && param) {
            ucCount = Math.max(0, Number.parseInt(param, 10));
          } else if (word === "u" && param) {
            let code = Number.parseInt(param, 10);
            if (code < 0) code += 65536;
            if (code > 0) currentText += String.fromCharCode(code);
            skipNextChars = ucCount;
          }
          i += 1 + match[0].length;
        } else {
          i += 2;
        }
      }
    } else if (ch === "\r" || ch === "\n") {
      i++;
    } else {
      if (skipNextChars > 0) {
        skipNextChars--;
      } else {
        currentText += ch;
      }
      i++;
    }
  }
  flushParagraph();
  return blocks;
}

export const rtfToPdfEngine: DocumentEngine<TypesetOptions> = {
  id: "rtf-to-pdf",
  async validateInput(files) {
    if (!files.length) throw new Error("Select an .rtf file.");
  },
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    ctx.onProgress({
      stage: "PROCESSING",
      percent: 55,
      message: `Parsing Rich Text "${file.name}"...`,
    });

    const rtf = await file.text();
    if (!rtf.trimStart().startsWith("{\\rtf")) {
      throw new Error(`"${file.name}" does not have a valid {\\rtf header.`);
    }
    const blocks = parseRtfToBlocks(rtf);
    if (blocks.length === 0) {
      blocks.push({ kind: "paragraph", text: "(Empty RTF document)" });
    }

    const { bytes, pageCount } = await typesetBlocksToPdf(blocks, options);
    return {
      files: [
        {
          name: withExtension(file.name, ".pdf"),
          mimeType: "application/pdf",
          bytes,
          pageCount,
        },
      ],
      summary: `Converted RTF document into ${pageCount} PDF page(s).`,
      stats: {
        originalBytes: file.size,
        processedBytes: bytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: pageCount,
      },
    };
  },
};

export const epubToPdfEngine: DocumentEngine<TypesetOptions> = {
  id: "epub-to-pdf",
  async validateInput(files) {
    if (!files.length) throw new Error("Select a DRM-free .epub file.");
  },
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const rawBytes = await readFileAsUint8Array(file);
    const { default: JSZip } = await import("jszip");
    const zip = await JSZip.loadAsync(rawBytes);

    const entries = Object.values(zip.files);
    assertSafeZipMetrics(entries.length, rawBytes.byteLength * 20);

    // Check DRM encryption
    if (zip.file("META-INF/encryption.xml")) {
      throw new Error(
        "This EPUB contains DRM/encryption (META-INF/encryption.xml) and cannot be converted."
      );
    }

    const containerXml =
      (await zip.file("META-INF/container.xml")?.async("string")) ?? "";
    const opfPathMatch = containerXml.match(/full-path\s*=\s*["']([^"']+)["']/i);
    const opfPath = opfPathMatch?.[1] || "";
    const opfDir = opfPath.includes("/")
      ? opfPath.slice(0, opfPath.lastIndexOf("/") + 1)
      : "";

    const orderedChapterPaths: string[] = [];
    if (opfPath && zip.file(opfPath)) {
      const opfXml = await zip.file(opfPath)!.async("string");
      const idToHref = new Map<string, string>();
      const itemRe = /<item\b([^>]+)>/gi;
      let im: RegExpExecArray | null;
      while ((im = itemRe.exec(opfXml)) !== null) {
        const attrs = im[1];
        const id = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i)?.[1];
        const href = attrs.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
        if (id && href) idToHref.set(id, decodeURIComponent(href));
      }

      const itemrefRe = /<itemref\b([^>]+)>/gi;
      let rm: RegExpExecArray | null;
      while ((rm = itemrefRe.exec(opfXml)) !== null) {
        const idref = rm[1].match(/\bidref\s*=\s*["']([^"']+)["']/i)?.[1];
        const href = idref ? idToHref.get(idref) : undefined;
        if (href) {
          orderedChapterPaths.push(`${opfDir}${href}`);
        }
      }
    }

    if (orderedChapterPaths.length === 0) {
      for (const name of Object.keys(zip.files).sort()) {
        if (/\.(xhtml|html|htm)$/i.test(name)) {
          orderedChapterPaths.push(name);
        }
      }
    }

    const allBlocks: LayoutBlock[] = [];
    for (let c = 0; c < orderedChapterPaths.length; c++) {
      if (ctx.signal.aborted) throw new DOMException("Cancelled", "AbortError");
      ctx.onProgress({
        stage: "PROCESSING",
        percent: 25 + Math.round(((c + 1) / orderedChapterPaths.length) * 60),
        message: `Reading EPUB chapter ${c + 1} of ${orderedChapterPaths.length}...`,
      });
      const entry = zip.file(orderedChapterPaths[c]);
      if (!entry) continue;
      const xhtml = await entry.async("string");
      const chapterBlocks = parseHtmlToLayoutBlocks(xhtml);
      if (chapterBlocks.length > 0) {
        if (allBlocks.length > 0) allBlocks.push({ kind: "page-break" });
        allBlocks.push(...chapterBlocks);
      }
    }

    if (allBlocks.length === 0) {
      throw new Error("No readable XHTML chapters found inside this EPUB.");
    }

    const { bytes, pageCount } = await typesetBlocksToPdf(allBlocks, options);
    return {
      files: [
        {
          name: withExtension(file.name, ".pdf"),
          mimeType: "application/pdf",
          bytes,
          pageCount,
        },
      ],
      summary: `Converted ${orderedChapterPaths.length} EPUB chapter(s) into ${pageCount} PDF pages.`,
      stats: {
        originalBytes: file.size,
        processedBytes: bytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: pageCount,
      },
    };
  },
};
