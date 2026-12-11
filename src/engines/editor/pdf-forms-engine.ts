import { PDFCheckBox, PDFDropdown, PDFRadioGroup, PDFTextField } from "@cantoo/pdf-lib";
import type { DocumentEngine } from "@/types/engine";
import { withExtension } from "@/lib/file-validation";
import {
  loadPdfDocument,
  readFileAsUint8Array,
  validateSingleOrMultiPdf,
} from "../pdf/pdf-shared";

export interface DetectedFormField {
  name: string;
  kind: "text" | "checkbox" | "dropdown" | "radio" | "unknown";
  value: string | boolean;
  options?: string[];
}

export interface NewFormFieldSpec {
  name: string;
  kind: "text" | "checkbox";
  pageNumber: number; // 1-based
  x: number; // normalized 0..1
  y: number;
  width: number;
  height: number;
  defaultValue?: string | boolean;
}

export interface PdfFormsOptions {
  fieldValues?: Record<string, string | boolean>;
  newFields?: NewFormFieldSpec[];
  flatten?: boolean;
}

export async function inspectPdfFormFields(
  bytes: Uint8Array,
  filename: string
): Promise<DetectedFormField[]> {
  const doc = await loadPdfDocument(bytes, filename);
  const form = doc.getForm();
  const fields = form.getFields();

  return fields.map((f) => {
    const name = f.getName();
    if (f instanceof PDFTextField) {
      return { name, kind: "text", value: f.getText() || "" };
    }
    if (f instanceof PDFCheckBox) {
      return { name, kind: "checkbox", value: f.isChecked() };
    }
    if (f instanceof PDFDropdown) {
      return {
        name,
        kind: "dropdown",
        value: f.getSelected()[0] || "",
        options: f.getOptions(),
      };
    }
    if (f instanceof PDFRadioGroup) {
      return {
        name,
        kind: "radio",
        value: f.getSelected() || "",
        options: f.getOptions(),
      };
    }
    return { name, kind: "unknown", value: "" };
  });
}

export const pdfFormsEngine: DocumentEngine<PdfFormsOptions> = {
  id: "pdf-forms",
  validateInput: validateSingleOrMultiPdf,
  async process(files, options, ctx) {
    const started = performance.now();
    const file = files[0];
    const bytes = await readFileAsUint8Array(file);
    const doc = await loadPdfDocument(bytes, file.name);
    const form = doc.getForm();

    ctx.onProgress({
      stage: "PROCESSING",
      percent: 50,
      message: "Updating & building PDF form fields...",
    });

    // 1. Update existing AcroForm fields
    if (options.fieldValues) {
      for (const [name, val] of Object.entries(options.fieldValues)) {
        try {
          const field = form.getField(name);
          if (field instanceof PDFTextField) {
            field.setText(String(val ?? ""));
          } else if (field instanceof PDFCheckBox) {
            if (Boolean(val)) field.check();
            else field.uncheck();
          } else if (field instanceof PDFDropdown && val) {
            field.select(String(val));
          } else if (field instanceof PDFRadioGroup && val) {
            field.select(String(val));
          }
        } catch {
          // Ignore missing field name
        }
      }
    }

    // 2. Create new fillable form fields if requested
    if (options.newFields && options.newFields.length > 0) {
      const total = doc.getPageCount();
      for (const spec of options.newFields) {
        const pageIdx = Math.min(total - 1, Math.max(0, spec.pageNumber - 1));
        const page = doc.getPage(pageIdx);
        const { width: pageW, height: pageH } = page.getSize();
        const w = Math.max(14, spec.width * pageW);
        const h = Math.max(14, spec.height * pageH);
        const x = spec.x * pageW;
        const y = Math.max(8, pageH - spec.y * pageH - h);

        if (spec.kind === "checkbox") {
          const cb = form.createCheckBox(spec.name);
          cb.addToPage(page, { x, y, width: w, height: h });
          if (Boolean(spec.defaultValue)) cb.check();
        } else {
          const tf = form.createTextField(spec.name);
          if (spec.defaultValue) tf.setText(String(spec.defaultValue));
          tf.addToPage(page, { x, y, width: w, height: h });
        }
      }
    }

    if (options.flatten) {
      form.flatten();
    }

    const outBytes = await doc.save({ useObjectStreams: true });
    return {
      files: [
        {
          name: withExtension(
            file.name,
            options.flatten ? "-form-flattened.pdf" : "-form.pdf"
          ),
          mimeType: "application/pdf",
          bytes: outBytes,
          pageCount: doc.getPageCount(),
        },
      ],
      summary: options.flatten
        ? "Saved and flattened PDF form fields."
        : "Saved editable PDF form.",
      stats: {
        originalBytes: file.size,
        processedBytes: outBytes.byteLength,
        durationMs: performance.now() - started,
        pagesProcessed: doc.getPageCount(),
      },
    };
  },
};
