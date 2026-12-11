import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import {
  compressPdfEngine,
  repairPdfEngine,
} from "@/engines/compression/compress-engines";
import {
  metadataViewerEngine,
  protectPdfEngine,
  removeMetadataEngine,
  securityInspectorEngine,
  unlockPdfEngine,
} from "@/engines/security/security-engines";
import type { EngineContext } from "@/types/engine";

const noopCtx: EngineContext = {
  onProgress: () => undefined,
  signal: new AbortController().signal,
};

async function makeMetaPdfFile(name: string): Promise<File> {
  const doc = await PDFDocument.create();
  doc.setTitle("Confidential Contract");
  doc.setAuthor("Alice Engineer");
  doc.setSubject("Testing Metadata");
  doc.setProducer("Custom Test Producer");
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const p = doc.addPage([595, 842]);
  p.drawText("Phase 3 Security & Compression Fixture", {
    x: 50,
    y: 780,
    size: 16,
    font,
  });
  const bytes = await doc.save();
  return new File(
    [bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer],
    name,
    { type: "application/pdf" }
  );
}

describe("Phase 3 Compression, Repair & Security Engines", () => {
  it("never claims compression savings when output is not smaller", async () => {
    const f = await makeMetaPdfFile("tiny.pdf");
    const res = await compressPdfEngine.process(
      [f],
      { level: "low", stripMetadata: true },
      noopCtx
    );
    expect(res.files[0].bytes.byteLength).toBeLessThanOrEqual(f.size);
    expect(res.stats?.reductionPercent ?? 0).toBeGreaterThanOrEqual(0);
  });

  it("encrypts with AES-256, rejects wrong password, and unlocks with valid password", async () => {
    const f = await makeMetaPdfFile("secret.pdf");
    const protectedRes = await protectPdfEngine.process(
      [f],
      {
        userPassword: "CorrectHorseBattery99!",
        ownerPassword: "OwnerPassword99!",
        algorithm: "AES-256",
        allowPrinting: true,
        allowCopying: false,
      },
      noopCtx
    );

    const encBytes = protectedRes.files[0].bytes;
    const encFile = new File(
      [encBytes.buffer.slice(encBytes.byteOffset, encBytes.byteOffset + encBytes.byteLength) as ArrayBuffer],
      "secret-protected.pdf",
      { type: "application/pdf" }
    );

    // Inspect reports encrypted = true
    const inspected = await securityInspectorEngine.process([encFile], {}, noopCtx);
    const report = inspected.extraJsonOutput as { isEncrypted: boolean };
    expect(report.isEncrypted).toBe(true);

    // Wrong password fails cleanly
    await expect(
      unlockPdfEngine.process([encFile], { password: "wrong-password" }, noopCtx)
    ).rejects.toThrow(/unable to unlock/i);

    // Correct password unlocks cleanly
    const unlockedRes = await unlockPdfEngine.process(
      [encFile],
      { password: "CorrectHorseBattery99!" },
      noopCtx
    );
    const unlockedDoc = await PDFDocument.load(unlockedRes.files[0].bytes);
    expect(unlockedDoc.isEncrypted).toBe(false);
    expect(unlockedDoc.getPageCount()).toBe(1);
  });

  it("removes Info metadata and reads metadata & page dimensions", async () => {
    const f = await makeMetaPdfFile("meta.pdf");
    const viewed = await metadataViewerEngine.process([f], {}, noopCtx);
    const metaBefore = viewed.extraJsonOutput as {
      metadata: { author: string | null; title: string | null };
      pageCount: number;
    };
    expect(metaBefore.metadata.author).toBe("Alice Engineer");
    expect(metaBefore.pageCount).toBe(1);

    const cleaned = await removeMetadataEngine.process([f], {}, noopCtx);
    const cleanDoc = await PDFDocument.load(cleaned.files[0].bytes);
    expect(cleanDoc.getAuthor() || "").toBe("");
    expect(cleanDoc.getTitle() || "").toBe("");
  });

  it("repairs a PDF with leading junk bytes before %PDF-", async () => {
    const f = await makeMetaPdfFile("clean.pdf");
    const origBytes = new Uint8Array(await f.arrayBuffer());
    const junk = new TextEncoder().encode("JUNK-PREAMBLE-BYTES");
    const damaged = new Uint8Array(junk.length + origBytes.length);
    damaged.set(junk, 0);
    damaged.set(origBytes, junk.length);

    const damagedFile = new File([damaged], "damaged.pdf", {
      type: "application/pdf",
    });
    const repaired = await repairPdfEngine.process([damagedFile], {}, noopCtx);
    const repairedDoc = await PDFDocument.load(repaired.files[0].bytes);
    expect(repairedDoc.getPageCount()).toBe(1);
  });
});
