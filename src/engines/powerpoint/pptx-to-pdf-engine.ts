import { PDFDocument, StandardFonts, rgb } from "@cantoo/pdf-lib";
import type { DocumentEngine } from "@/types/engine";
import {
  assertSafeZipMetrics,
  sanitizeFilename,
  withExtension,
} from "@/lib/file-validation";
import { readFileAsUint8Array } from "../pdf/pdf-shared";
import { toWinAnsiSafeText } from "../pdf/pdf-typesetter";

function decodeXmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function extractParagraphsFromSlideXml(xml: string): string[] {
  const paragraphs: string[] = [];
  const pRe = /<a:p\b[^>]*>([\s\S]*?)<\/a:p>/gi;
  let pm: RegExpExecArray | null;
  while ((pm = pRe.exec(xml)) !== null) {
    const tRe = /<a:t\b[^>]*>([\s\S]*?)<\/a:t>/gi;
    let tm: RegExpExecArray | null;
    let line = "";
    while ((tm = tRe.exec(pm[1])) !== null) {
      line += decodeXmlEntities(tm[1]);
    }
    if (line.trim()) paragraphs.push(line.trim());
  }
  return paragraphs;
}

export const pptToPdfEngine: DocumentEngine<Record<string, unknown>> = {
  id: "ppt-to-pdf",
  async validateInput(files) {
    if (!files.length) throw new Error("Select a .pptx PowerPoint file.");
    for (const f of files) {
      if (!f.name.toLowerCase().endsWith(".pptx")) {
        throw new Error(
          `"${sanitizeFilename(f.name)}" is not a .pptx presentation.`
        );
      }
    }
  },
  async process(files, _options, ctx) {
    const started = performance.now();
    const { default: JSZip } = await import("jszip");
    const outFiles = [];
    let totalOrig = 0;
    let totalProc = 0;
    let totalSlides = 0;

    for (let fIdx = 0; fIdx < files.length; fIdx++) {
      const file = files[fIdx];
      totalOrig += file.size;
      const rawBytes = await readFileAsUint8Array(file);
      const zip = await JSZip.loadAsync(rawBytes);
      const entries = Object.values(zip.files);
      assertSafeZipMetrics(entries.length, rawBytes.byteLength * 20);

      // Determine slide dimensions from ppt/presentation.xml (in EMUs: 1 pt = 12700 EMU)
      let slideW = 960;
      let slideH = 540;
      const presXml = await zip.file("ppt/presentation.xml")?.async("string");
      if (presXml) {
        const sz = presXml.match(
          /<p:sldSz[^>]*\bcx\s*=\s*"(\d+)"[^>]*\bcy\s*=\s*"(\d+)"/i
        );
        if (sz) {
          slideW = Math.max(300, Math.round(Number(sz[1]) / 12700));
          slideH = Math.max(200, Math.round(Number(sz[2]) / 12700));
        }
      }

      const slideFiles = Object.keys(zip.files)
        .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
        .sort((a, b) => {
          const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
          const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
          return na - nb;
        });

      if (slideFiles.length === 0) {
        throw new Error(`No slides found inside "${file.name}".`);
      }

      const pdfDoc = await PDFDocument.create();
      const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      for (let s = 0; s < slideFiles.length; s++) {
        if (ctx.signal.aborted) throw new DOMException("Cancelled", "AbortError");
        ctx.onProgress({
          stage: "PROCESSING",
          percent: 25 + Math.round(((s + 1) / slideFiles.length) * 65),
          message: `Rendering slide ${s + 1} of ${slideFiles.length}...`,
        });

        const slidePath = slideFiles[s];
        const slideXml = await zip.file(slidePath)!.async("string");
        const paragraphs = extractParagraphsFromSlideXml(slideXml);

        const page = pdfDoc.addPage([slideW, slideH]);
        // Clean slide frame
        page.drawRectangle({
          x: 0,
          y: 0,
          width: slideW,
          height: slideH,
          color: rgb(1, 1, 1),
        });
        page.drawRectangle({
          x: 0,
          y: slideH - 6,
          width: slideW,
          height: 6,
          color: rgb(0.86, 0.15, 0.15),
        });

        let cursorY = slideH - 42;
        const marginX = 48;
        const maxW = slideW - marginX * 2;

        paragraphs.forEach((para, idx) => {
          if (cursorY < 40) return;
          const isTitle = idx === 0;
          const size = isTitle ? 22 : 13;
          const font = isTitle ? fontBold : fontRegular;
          const safe = toWinAnsiSafeText(para);
          const words = safe.split(/\s+/).filter(Boolean);
          let line = "";

          for (const w of words) {
            const cand = line ? `${line} ${w}` : w;
            if (font.widthOfTextAtSize(cand, size) <= maxW) {
              line = cand;
            } else {
              if (line && cursorY >= 36) {
                page.drawText(line, {
                  x: marginX,
                  y: cursorY,
                  size,
                  font,
                  color: isTitle
                    ? rgb(0.06, 0.09, 0.16)
                    : rgb(0.2, 0.25, 0.33),
                });
                cursorY -= size * 1.45;
              }
              line = w;
            }
          }
          if (line && cursorY >= 36) {
            page.drawText(line, {
              x: marginX,
              y: cursorY,
              size,
              font,
              color: isTitle ? rgb(0.06, 0.09, 0.16) : rgb(0.2, 0.25, 0.33),
            });
            cursorY -= size * 1.65;
          }
        });

        // Embed slide images referenced by slide relationships if PNG/JPG
        const slideFilename = slidePath.split("/").pop()!;
        const relsPath = `ppt/slides/_rels/${slideFilename}.rels`;
        const relsXml = await zip.file(relsPath)?.async("string");
        if (relsXml && cursorY > 90) {
          const targetRe = /Target\s*=\s*"\.\.\/media\/([^"]+\.(png|jpe?g))"/gi;
          let tm: RegExpExecArray | null;
          let imgX = marginX;
          while ((tm = targetRe.exec(relsXml)) !== null) {
            const mediaEntry = zip.file(`ppt/media/${tm[1]}`);
            if (!mediaEntry) continue;
            try {
              const imgBytes = await mediaEntry.async("uint8array");
              const embedded = tm[2].toLowerCase() === "png"
                ? await pdfDoc.embedPng(imgBytes)
                : await pdfDoc.embedJpg(imgBytes);
              const maxImgH = Math.max(60, cursorY - 28);
              const maxImgW = Math.min(260, slideW - imgX - marginX);
              if (maxImgW < 40) break;
              const scale = Math.min(
                1,
                maxImgW / embedded.width,
                maxImgH / embedded.height
              );
              const w = embedded.width * scale;
              const h = embedded.height * scale;
              page.drawImage(embedded, {
                x: imgX,
                y: Math.max(24, cursorY - h),
                width: w,
                height: h,
              });
              imgX += w + 16;
            } catch {
              // ignore unsupported image compression
            }
          }
        }

        // Slide number footer
        const footer = `${s + 1} / ${slideFiles.length}`;
        page.drawText(footer, {
          x: slideW - marginX - fontRegular.widthOfTextAtSize(footer, 9),
          y: 14,
          size: 9,
          font: fontRegular,
          color: rgb(0.45, 0.5, 0.58),
        });
      }

      const outBytes = await pdfDoc.save({ useObjectStreams: true });
      totalProc += outBytes.byteLength;
      totalSlides += slideFiles.length;
      outFiles.push({
        name: withExtension(file.name, ".pdf"),
        mimeType: "application/pdf",
        bytes: outBytes,
        pageCount: slideFiles.length,
      });
    }

    return {
      files: outFiles,
      summary: `Converted ${totalSlides} PowerPoint slide(s) into PDF.`,
      warnings: [
        "Client-side OOXML parser extracts slide dimensions, text hierarchy, and embedded PNG/JPEG images. Complex PowerPoint animations, SmartArt, and chart graphics are omitted.",
      ],
      stats: {
        originalBytes: totalOrig,
        processedBytes: totalProc,
        durationMs: performance.now() - started,
        pagesProcessed: totalSlides,
      },
    };
  },
};
