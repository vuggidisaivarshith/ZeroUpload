import { cleanupPdfJsDocument, getPdfJs, openPdfJsDocument } from "@/lib/pdfjs-client";

export interface ExtractedTextRun {
  text: string;
  x: number;
  y: number; // baseline Y in top-down coordinates (0 = top of page)
  width: number;
  height: number;
  fontSize: number;
  isBold: boolean;
  isItalic: boolean;
}

export interface ExtractedLine {
  y: number;
  height: number;
  fontSize: number;
  runs: ExtractedTextRun[];
  text: string;
  isBold: boolean;
}

export interface ExtractedBlock {
  kind: "heading" | "paragraph" | "list-item" | "table";
  headingLevel?: 1 | 2 | 3;
  text: string;
  lines: ExtractedLine[];
  rows?: string[][];
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ExtractedImageAsset {
  pageNumber: number;
  width: number;
  height: number;
  pngBytes: Uint8Array;
}

export interface AnalyzedPdfPage {
  pageNumber: number;
  widthPt: number;
  heightPt: number;
  lines: ExtractedLine[];
  blocks: ExtractedBlock[];
  tableRows: string[][];
  plainText: string;
  images: ExtractedImageAsset[];
}

export interface AnalyzedPdfDocument {
  pageCount: number;
  medianBodyFontSize: number;
  totalCharacters: number;
  isLikelyScanned: boolean;
  pages: AnalyzedPdfPage[];
}

function median(values: number[]): number {
  if (values.length === 0) return 11;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

async function imageBitmapToPngBytesBrowser(
  bitmap: ImageBitmap
): Promise<Uint8Array> {
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");
  ctx.drawImage(bitmap, 0, 0);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Blob encoding failed"))),
      "image/png"
    )
  );
  return new Uint8Array(await blob.arrayBuffer());
}

function rgbaToPngBytesBrowser(
  data: Uint8ClampedArray,
  width: number,
  height: number
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("Canvas 2D unavailable"));
      return;
    }
    const imgData = new ImageData(new Uint8ClampedArray(data), width, height);
    ctx.putImageData(imgData, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Blob encoding failed"));
        return;
      }
      blob.arrayBuffer().then((ab) => resolve(new Uint8Array(ab)));
    }, "image/png");
  });
}

function groupRunsIntoLines(runs: ExtractedTextRun[]): ExtractedLine[] {
  if (runs.length === 0) return [];
  const sorted = [...runs].sort((a, b) => a.y - b.y || a.x - b.x);
  const lines: ExtractedLine[] = [];

  for (const run of sorted) {
    const last = lines[lines.length - 1];
    const tolerance = Math.max(3, run.fontSize * 0.45);
    if (last && Math.abs(last.y - run.y) <= tolerance) {
      last.runs.push(run);
      last.height = Math.max(last.height, run.height);
      last.fontSize = Math.max(last.fontSize, run.fontSize);
    } else {
      lines.push({
        y: run.y,
        height: run.height,
        fontSize: run.fontSize,
        runs: [run],
        text: "",
        isBold: run.isBold,
      });
    }
  }

  for (const line of lines) {
    line.runs.sort((a, b) => a.x - b.x);
    let combined = "";
    let prevEndX: number | null = null;
    for (const r of line.runs) {
      if (prevEndX !== null) {
        const gap = r.x - prevEndX;
        if (gap > Math.max(2, r.fontSize * 0.22) && !combined.endsWith(" ")) {
          combined += " ";
        }
      }
      combined += r.text;
      prevEndX = r.x + r.width;
    }
    line.text = combined.replace(/\s+/g, " ").trim();
    line.isBold = line.runs.every((r) => r.isBold || !r.text.trim());
  }

  return lines.filter((l) => l.text.length > 0);
}

/**
 * Splits a line into column cells when consecutive runs are separated by wide horizontal gaps.
 */
function splitLineIntoCells(line: ExtractedLine): Array<{ x: number; text: string }> {
  const cells: Array<{ x: number; text: string }> = [];
  let currentX = line.runs[0]?.x ?? 0;
  let currentText = "";
  let prevEndX: number | null = null;

  for (const r of line.runs) {
    const gap = prevEndX === null ? 0 : r.x - prevEndX;
    const cellBreakThreshold = Math.max(18, r.fontSize * 1.4);
    if (prevEndX !== null && gap >= cellBreakThreshold && currentText.trim()) {
      cells.push({ x: currentX, text: currentText.trim() });
      currentX = r.x;
      currentText = r.text;
    } else {
      if (
        prevEndX !== null &&
        gap > Math.max(2, r.fontSize * 0.22) &&
        !currentText.endsWith(" ")
      ) {
        currentText += " ";
      }
      currentText += r.text;
    }
    prevEndX = r.x + r.width;
  }
  if (currentText.trim()) {
    cells.push({ x: currentX, text: currentText.trim() });
  }
  return cells;
}

function clusterColumnAnchors(
  splitLines: Array<Array<{ x: number; text: string }>>
): number[] {
  const xs = splitLines.flatMap((cells) => cells.map((c) => c.x)).sort((a, b) => a - b);
  const anchors: number[] = [];
  for (const x of xs) {
    const match = anchors.find((a) => Math.abs(a - x) <= 22);
    if (match === undefined) anchors.push(x);
  }
  return anchors.sort((a, b) => a - b);
}

function alignCellsToAnchors(
  cells: Array<{ x: number; text: string }>,
  anchors: number[]
): string[] {
  const row = new Array<string>(anchors.length).fill("");
  for (const cell of cells) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < anchors.length; i++) {
      const dist = Math.abs(anchors[i] - cell.x);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    row[bestIdx] = row[bestIdx] ? `${row[bestIdx]} ${cell.text}` : cell.text;
  }
  return row;
}

function segmentLinesIntoBlocks(
  lines: ExtractedLine[],
  medianFontSize: number
): { blocks: ExtractedBlock[]; tableRows: string[][] } {
  const blocks: ExtractedBlock[] = [];
  const tableRows: string[][] = [];

  let idx = 0;
  while (idx < lines.length) {
    const line = lines[idx];
    const cells = splitLineIntoCells(line);

    // Check for multi-row tabular region (>= 2 consecutive multi-cell lines)
    if (cells.length >= 2) {
      const tableGroup: Array<{
        line: ExtractedLine;
        cells: Array<{ x: number; text: string }>;
      }> = [{ line, cells }];

      let scan = idx + 1;
      while (scan < lines.length) {
        const nextLine = lines[scan];
        const nextCells = splitLineIntoCells(nextLine);
        if (nextCells.length >= 2) {
          tableGroup.push({ line: nextLine, cells: nextCells });
          scan++;
        } else {
          break;
        }
      }

      if (tableGroup.length >= 2) {
        const anchors = clusterColumnAnchors(tableGroup.map((g) => g.cells));
        const rows = tableGroup.map((g) => alignCellsToAnchors(g.cells, anchors));
        tableRows.push(...rows);
        blocks.push({
          kind: "table",
          text: rows.map((r) => r.join(" | ")).join("\n"),
          lines: tableGroup.map((g) => g.line),
          rows,
          x: tableGroup[0].line.runs[0]?.x ?? 40,
          y: tableGroup[0].line.y,
          width: 480,
          height:
            tableGroup[tableGroup.length - 1].line.y -
            tableGroup[0].line.y +
            tableGroup[0].line.height,
        });
        idx = scan;
        continue;
      }
    }

    // Heading detection
    if (
      line.fontSize >= medianFontSize * 1.2 ||
      (line.isBold && line.text.length < 90 && line.fontSize >= medianFontSize)
    ) {
      const level: 1 | 2 | 3 =
        line.fontSize >= medianFontSize * 1.6
          ? 1
          : line.fontSize >= medianFontSize * 1.3
            ? 2
            : 3;
      blocks.push({
        kind: "heading",
        headingLevel: level,
        text: line.text,
        lines: [line],
        x: line.runs[0]?.x ?? 40,
        y: line.y,
        width: 480,
        height: line.height,
      });
      idx++;
      continue;
    }

    // Bullet / numbered list detection
    if (/^([•●▪\-*]|(\d+[.)]))\s+/.test(line.text)) {
      blocks.push({
        kind: "list-item",
        text: line.text,
        lines: [line],
        x: line.runs[0]?.x ?? 40,
        y: line.y,
        width: 480,
        height: line.height,
      });
      idx++;
      continue;
    }

    // Merge consecutive close paragraph lines
    const paraLines: ExtractedLine[] = [line];
    let pScan = idx + 1;
    while (pScan < lines.length) {
      const prev = paraLines[paraLines.length - 1];
      const next = lines[pScan];
      const nextCells = splitLineIntoCells(next);
      const yGap = next.y - prev.y;
      if (
        nextCells.length >= 2 ||
        next.fontSize >= medianFontSize * 1.2 ||
        /^([•●▪\-*]|(\d+[.)]))\s+/.test(next.text) ||
        yGap > prev.fontSize * 1.9
      ) {
        break;
      }
      paraLines.push(next);
      pScan++;
    }

    blocks.push({
      kind: "paragraph",
      text: paraLines.map((l) => l.text).join(" "),
      lines: paraLines,
      x: paraLines[0].runs[0]?.x ?? 40,
      y: paraLines[0].y,
      width: 480,
      height:
        paraLines[paraLines.length - 1].y -
        paraLines[0].y +
        paraLines[0].height,
    });
    idx = pScan;
  }

  return { blocks, tableRows };
}

export async function analyzePdfLayout(
  bytes: Uint8Array,
  options: {
    extractImages?: boolean;
    onPage?: (page: number, total: number) => void;
    signal?: AbortSignal;
  } = {}
): Promise<AnalyzedPdfDocument> {
  const { extractImages = false, onPage, signal } = options;
  const pdfjs = await getPdfJs();
  const pdfjsDoc = await openPdfJsDocument(bytes);
  const totalPages = pdfjsDoc.numPages;

  const rawPageData: Array<{
    pageNumber: number;
    widthPt: number;
    heightPt: number;
    lines: ExtractedLine[];
    images: ExtractedImageAsset[];
  }> = [];

  const allFontSizes: number[] = [];
  let totalCharacters = 0;

  try {
    for (let p = 1; p <= totalPages; p++) {
      if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
      onPage?.(p, totalPages);

      const page = await pdfjsDoc.getPage(p);
      const viewport = page.getViewport({ scale: 1 });
      const textContent = await page.getTextContent();

      const runs: ExtractedTextRun[] = [];
      const styles = (textContent.styles || {}) as Record<
        string,
        { fontFamily?: string }
      >;

      for (const item of textContent.items) {
        if (!("str" in item)) continue;
        const text = item.str;
        if (!text.trim()) continue;
        totalCharacters += text.trim().length;

        const tx = item.transform; // [a, b, c, d, e, f]
        const fontSize = Math.max(
          6,
          Math.hypot(tx[0], tx[1]) || Math.abs(item.height) || 11
        );
        const x = tx[4];
        const y = viewport.height - tx[5]; // convert bottom-up to top-down
        const fontName =
          styles[item.fontName]?.fontFamily || item.fontName || "";
        const isBold = /bold|black|heavy|semibold/i.test(fontName);
        const isItalic = /italic|oblique/i.test(fontName);

        allFontSizes.push(fontSize);
        runs.push({
          text,
          x,
          y,
          width: Math.max(0, item.width),
          height: fontSize,
          fontSize,
          isBold,
          isItalic,
        });
      }

      const lines = groupRunsIntoLines(runs);
      const images: ExtractedImageAsset[] = [];

      if (extractImages && typeof document !== "undefined" && pdfjs) {
        try {
          // Trigger PDF.js image XObject decoding on a lightweight offscreen render
          const scratchCanvas = document.createElement("canvas");
          const smallVp = page.getViewport({ scale: 0.25 });
          scratchCanvas.width = Math.max(1, Math.round(smallVp.width));
          scratchCanvas.height = Math.max(1, Math.round(smallVp.height));
          const scratchCtx = scratchCanvas.getContext("2d");
          if (scratchCtx) {
            await page.render({
              canvasContext: scratchCtx,
              canvas: scratchCanvas,
              viewport: smallVp,
            }).promise;
          }

          const ops = await page.getOperatorList();
          const seenNames = new Set<string>();

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const extractImgObj = async (imgObj: any) => {
            if (!imgObj || !imgObj.width || !imgObj.height) return;
            if (typeof ImageBitmap !== "undefined" && imgObj.bitmap instanceof ImageBitmap) {
              const pngBytes = await imageBitmapToPngBytesBrowser(imgObj.bitmap);
              images.push({
                pageNumber: p,
                width: imgObj.width,
                height: imgObj.height,
                pngBytes,
              });
              return;
            }
            if (!imgObj.data) return;
            const pixelCount = imgObj.width * imgObj.height;
            let rgba: Uint8ClampedArray;
            if (imgObj.data.length === pixelCount * 4) {
              rgba = new Uint8ClampedArray(imgObj.data);
            } else if (imgObj.data.length === pixelCount * 3) {
              rgba = new Uint8ClampedArray(pixelCount * 4);
              for (
                let srcIdx = 0, dstIdx = 0;
                srcIdx < imgObj.data.length;
                srcIdx += 3, dstIdx += 4
              ) {
                rgba[dstIdx] = imgObj.data[srcIdx];
                rgba[dstIdx + 1] = imgObj.data[srcIdx + 1];
                rgba[dstIdx + 2] = imgObj.data[srcIdx + 2];
                rgba[dstIdx + 3] = 255;
              }
            } else if (imgObj.data.length === pixelCount) {
              rgba = new Uint8ClampedArray(pixelCount * 4);
              for (let s = 0, d = 0; s < imgObj.data.length; s++, d += 4) {
                const v = imgObj.data[s];
                rgba[d] = v;
                rgba[d + 1] = v;
                rgba[d + 2] = v;
                rgba[d + 3] = 255;
              }
            } else {
              return;
            }
            const pngBytes = await rgbaToPngBytesBrowser(
              rgba,
              imgObj.width,
              imgObj.height
            );
            images.push({
              pageNumber: p,
              width: imgObj.width,
              height: imgObj.height,
              pngBytes,
            });
          };

          for (let i = 0; i < ops.fnArray.length; i++) {
            const fn = ops.fnArray[i];
            if (fn === pdfjs.OPS.paintImageXObject) {
              const objName = String(ops.argsArray[i][0]);
              if (seenNames.has(objName)) continue;
              seenNames.add(objName);
              try {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const imgObj: any = await new Promise((resolve) => {
                  const timer = window.setTimeout(() => resolve(null), 1500);
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  const store = objName.startsWith("g_") ? page.commonObjs : page.objs;
                  store.get(
                    objName,
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (data: any) => {
                      window.clearTimeout(timer);
                      resolve(data);
                    },
                    () => {
                      window.clearTimeout(timer);
                      resolve(null);
                    }
                  );
                });
                await extractImgObj(imgObj);
              } catch {
                // Skip unreadable image objects
              }
            } else if (fn === pdfjs.OPS.paintInlineImageXObject) {
              try {
                await extractImgObj(ops.argsArray[i][0]);
              } catch {
                // Skip inline image errors
              }
            }
          }
        } catch {
          // Ignore operator extraction failures
        }
      }

      rawPageData.push({
        pageNumber: p,
        widthPt: viewport.width,
        heightPt: viewport.height,
        lines,
        images,
      });

      page.cleanup();
    }
  } finally {
    await cleanupPdfJsDocument(pdfjsDoc);
  }

  const medianBodyFontSize = median(allFontSizes);
  const pages: AnalyzedPdfPage[] = rawPageData.map((raw) => {
    const { blocks, tableRows } = segmentLinesIntoBlocks(
      raw.lines,
      medianBodyFontSize
    );
    return {
      pageNumber: raw.pageNumber,
      widthPt: raw.widthPt,
      heightPt: raw.heightPt,
      lines: raw.lines,
      blocks,
      tableRows,
      plainText: raw.lines.map((l) => l.text).join("\n"),
      images: raw.images,
    };
  });

  return {
    pageCount: totalPages,
    medianBodyFontSize,
    totalCharacters,
    isLikelyScanned: totalPages > 0 && totalCharacters < 15,
    pages,
  };
}
