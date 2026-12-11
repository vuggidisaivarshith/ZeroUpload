import type { DocumentEngine } from "@/types/engine";
import { withExtension } from "@/lib/file-validation";
import { analyzePdfLayout } from "../pdf/pdf-layout-analyzer";
import {
  loadPdfDocument,
  readFileAsUint8Array,
  validateSingleOrMultiPdf,
} from "../pdf/pdf-shared";

const STOPWORDS = new Set([
  "the", "and", "for", "that", "with", "this", "from", "are", "was", "were",
  "have", "has", "had", "not", "but", "can", "will", "into", "their", "they",
  "which", "when", "where", "what", "who", "also", "been", "being", "than",
  "then", "such", "more", "some", "these", "those", "about", "other",
]);

export const summarizePdfEngine: DocumentEngine<{ sentenceCount?: number }> = {
  id: "summarize-pdf",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    await loadPdfDocument(bytes, file.name);

    const analysis = await analyzePdfLayout(bytes, {
      onPage: (p, t) =>
        ctx.onProgress({
          stage: "PROCESSING",
          percent: 25 + Math.round((p / t) * 55),
          message: `Analyzing text on page ${p} of ${t}...`,
        }),
      signal: ctx.signal,
    });

    if (analysis.isLikelyScanned) {
      throw new Error(
        "This PDF contains no selectable text layer. Run OCR PDF first before summarizing."
      );
    }

    const fullText = analysis.pages.map((p) => p.plainText).join("\n");
    const sentences = fullText
      .replace(/\s+/g, " ")
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 25);

    if (sentences.length === 0) {
      throw new Error("Not enough complete sentences found to summarize.");
    }

    const freq = new Map<string, number>();
    for (const s of sentences) {
      for (const word of s.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []) {
        if (!STOPWORDS.has(word)) {
          freq.set(word, (freq.get(word) ?? 0) + 1);
        }
      }
    }

    const scored = sentences.map((sentence, idx) => {
      const words = sentence.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];
      const score =
        words.reduce((sum, w) => sum + (freq.get(w) ?? 0), 0) /
          Math.max(1, Math.sqrt(words.length)) +
        (idx < 3 ? 2.0 : 0);
      return { idx, sentence, score };
    });

    const targetCount = Math.min(
      sentences.length,
      Math.max(3, Number(options.sentenceCount ?? 6))
    );
    const top = scored
      .sort((a, b) => b.score - a.score)
      .slice(0, targetCount)
      .sort((a, b) => a.idx - b.idx);

    const md = [
      `# Local Extractive Summary: ${file.name}`,
      `> Note: Generated 100% locally via extractive sentence ranking. Cloud generative AI is disabled to preserve document privacy.`,
      `## Key Sentences (${top.length} of ${sentences.length})`,
      ...top.map((item) => `- ${item.sentence}`),
    ].join("\n\n");

    const outBytes = new TextEncoder().encode(md);
    return {
      files: [
        {
          name: withExtension(file.name, "-summary.md"),
          mimeType: "text/markdown;charset=utf-8",
          bytes: outBytes,
          pageCount: analysis.pageCount,
        },
      ],
      summary: `Extracted ${top.length} key sentence(s) locally from ${analysis.pageCount} page(s).`,
      warnings: [
        "Generative neural summarization is unavailable without an external/local LLM; this summary uses deterministic local extractive scoring.",
      ],
      extraTextOutput: md,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: analysis.pageCount,
      },
    };
  },
};

export const translatePdfEngine: DocumentEngine<{
  sourceLang?: string;
  targetLang?: string;
}> = {
  id: "translate-pdf",
  async validateInput(files) {
    if (!files.length) throw new Error("Select a PDF or TXT file.");
  },
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];

    // Check browser on-device Translator API (Chrome built-in AI Translator)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = typeof window !== "undefined" ? (window as any) : null;
    const TranslatorCtor = win?.Translator || win?.ai?.translator;

    if (!TranslatorCtor) {
      throw new Error(
        "On-device translation model is unavailable in this browser. To protect your privacy, this platform never sends document contents to external cloud translation APIs."
      );
    }

    let sourceText = "";
    if (file.name.toLowerCase().endsWith(".pdf")) {
      const bytes = await readFileAsUint8Array(file);
      await loadPdfDocument(bytes, file.name);
      const analysis = await analyzePdfLayout(bytes, { signal: ctx.signal });
      sourceText = analysis.pages.map((p) => p.plainText).join("\n\n");
    } else {
      sourceText = await file.text();
    }

    if (!sourceText.trim()) {
      throw new Error("No text found to translate.");
    }

    const sourceLanguage = options.sourceLang || "en";
    const targetLanguage = options.targetLang || "es";

    if (typeof TranslatorCtor.availability === "function") {
      const avail = await TranslatorCtor.availability({
        sourceLanguage,
        targetLanguage,
      });
      if (avail === "unavailable") {
        throw new Error(
          `On-device translation model is unavailable for ${sourceLanguage} -> ${targetLanguage} in this browser.`
        );
      }
      if (
        (avail === "downloadable" || avail === "downloading") &&
        typeof navigator !== "undefined" &&
        !navigator.onLine
      ) {
        throw new Error(
          `On-device translation model (${sourceLanguage} -> ${targetLanguage}) is not downloaded yet for offline use.`
        );
      }
    }

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 55,
      message: `Translating locally (${sourceLanguage} -> ${targetLanguage})...`,
    });

    const translator = await Promise.race([
      TranslatorCtor.create({
        sourceLanguage,
        targetLanguage,
        signal: ctx.signal,
      }),
      new Promise<never>((_, reject) =>
        window.setTimeout(
          () =>
            reject(
              new Error(
                "On-device translation model download timed out or is unavailable in this browser session."
              )
            ),
          8000
        )
      ),
    ]);
    const translated = await translator.translate(sourceText);
    const outBytes = new TextEncoder().encode(translated);

    return {
      files: [
        {
          name: withExtension(file.name, `-${targetLanguage}.txt`),
          mimeType: "text/plain;charset=utf-8",
          bytes: outBytes,
        },
      ],
      summary: `Translated locally from ${sourceLanguage} to ${targetLanguage}.`,
      extraTextOutput: translated,
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
      },
    };
  },
};
