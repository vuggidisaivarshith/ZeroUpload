import type { LayoutBlock } from "../pdf/pdf-typesetter";

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, num) =>
      String.fromCharCode(Number.parseInt(num, 10))
    )
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
      String.fromCharCode(Number.parseInt(hex, 16))
    );
}

function stripTags(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, "")
  )
    .replace(/[ \t]+/g, " ")
    .trim();
}

function base64ToUint8Array(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

/**
 * Converts HTML (from Mammoth DOCX, HTML files, or EPUB XHTML) into structured
 * PDF layout blocks safely without executing scripts or relying on browser-only DOM APIs.
 */
export function parseHtmlToLayoutBlocks(rawHtml: string): LayoutBlock[] {
  const safeHtml = rawHtml
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/<head[\s\S]*?>[\s\S]*?<\/head>/gi, "");

  const blocks: LayoutBlock[] = [];

  // Match top-level structural tags in document order
  const tokenRegex =
    /<(h[1-6]|p|li|tr|table|img|pre|blockquote)\b([^>]*)>([\s\S]*?)<\/\1>|<img\b([^>]*?)\/?>/gi;

  // First extract tables separately so nested <tr> inside <table> isn't duplicated
  let pos = 0;
  const tableRe = /<table\b[^>]*>([\s\S]*?)<\/table>/gi;
  const segments: Array<{ type: "html" | "table"; content: string }> = [];
  let tMatch: RegExpExecArray | null;
  while ((tMatch = tableRe.exec(safeHtml)) !== null) {
    if (tMatch.index > pos) {
      segments.push({ type: "html", content: safeHtml.slice(pos, tMatch.index) });
    }
    segments.push({ type: "table", content: tMatch[1] });
    pos = tMatch.index + tMatch[0].length;
  }
  if (pos < safeHtml.length) {
    segments.push({ type: "html", content: safeHtml.slice(pos) });
  }

  for (const seg of segments) {
    if (seg.type === "table") {
      const rows: string[][] = [];
      const rowRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
      let rMatch: RegExpExecArray | null;
      while ((rMatch = rowRe.exec(seg.content)) !== null) {
        const cells: string[] = [];
        const cellRe = /<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gi;
        let cMatch: RegExpExecArray | null;
        while ((cMatch = cellRe.exec(rMatch[1])) !== null) {
          cells.push(stripTags(cMatch[2]));
        }
        if (cells.length > 0) rows.push(cells);
      }
      if (rows.length > 0) {
        blocks.push({ kind: "table", rows });
      }
      continue;
    }

    const part = seg.content;
    const blockRe =
      /<(h[1-6]|p|ol|ul|li|pre|blockquote)\b[^>]*>([\s\S]*?)<\/\1>|<img\b([^>]*?)\/?>/gi;
    let m: RegExpExecArray | null;
    let matchedAny = false;
    while ((m = blockRe.exec(part)) !== null) {
      matchedAny = true;
      if (m[3] !== undefined) {
        // Standalone <img>
        const srcMatch = m[3].match(/src\s*=\s*["'](data:image\/(png|jpeg|jpg);base64,([^"']+))["']/i);
        if (srcMatch) {
          const mime =
            srcMatch[2].toLowerCase() === "png" ? "image/png" : "image/jpeg";
          try {
            blocks.push({
              kind: "image",
              bytes: base64ToUint8Array(srcMatch[3]),
              mimeType: mime,
            });
          } catch {
            // ignore malformed data URI
          }
        }
        continue;
      }

      const tag = m[1].toLowerCase();
      const inner = m[2];

      if (tag === "ol" || tag === "ul") {
        const isOrdered = tag === "ol";
        const liRe = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;
        let liMatch: RegExpExecArray | null;
        let idx = 1;
        while ((liMatch = liRe.exec(inner)) !== null) {
          const liText = stripTags(liMatch[1]);
          if (liText) {
            blocks.push({
              kind: "list-item",
              text: liText,
              ordered: isOrdered,
              index: idx++,
            });
          }
        }
        continue;
      }

      // Extract all embedded images inside <p> / <blockquote>
      const imgRe =
        /<img\b[^>]*src\s*=\s*["'](data:image\/(png|jpeg|jpg);base64,([^"']+))["'][^>]*>/gi;
      for (const imgMatch of inner.matchAll(imgRe)) {
        const mime =
          imgMatch[2].toLowerCase() === "png" ? "image/png" : "image/jpeg";
        try {
          blocks.push({
            kind: "image",
            bytes: base64ToUint8Array(imgMatch[3]),
            mimeType: mime,
          });
        } catch {
          // ignore
        }
      }

      const text = stripTags(inner);
      if (!text) continue;

      if (tag.startsWith("h")) {
        const lvl = Number.parseInt(tag.slice(1), 10);
        blocks.push({
          kind: "heading",
          level: lvl <= 1 ? 1 : lvl === 2 ? 2 : 3,
          text,
        });
      } else if (tag === "li") {
        blocks.push({ kind: "list-item", text });
      } else if (tag === "pre") {
        blocks.push({ kind: "paragraph", text, monospace: true });
      } else {
        const isBold = /^<(strong|b)\b/i.test(inner.trim());
        const isItalic = /^<(em|i)\b/i.test(inner.trim());
        blocks.push({
          kind: "paragraph",
          text,
          bold: isBold,
          italic: isItalic,
        });
      }
    }

    if (!matchedAny) {
      const fallback = stripTags(part);
      if (fallback) {
        for (const line of fallback.split(/\n{2,}/)) {
          if (line.trim()) blocks.push({ kind: "paragraph", text: line.trim() });
        }
      }
    }
  }

  void tokenRegex;
  return blocks;
}
