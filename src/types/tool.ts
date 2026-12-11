import type { CapabilityStatus } from "./engine";

export type ToolCategoryId =
  | "organize-pdf"
  | "compress-optimize"
  | "pdf-to-other"
  | "convert-to-pdf"
  | "edit-pdf"
  | "ocr-extract"
  | "security"
  | "additional";

export interface ToolFaqItem {
  question: string;
  answer: string;
}

export interface ToolDefinition {
  slug: string;
  name: string;
  shortTitle: string;
  description: string;
  category: ToolCategoryId;
  popular?: boolean;
  iconName: string;
  inputFormats: string[];
  acceptAttribute: string;
  outputFormats: string[];
  maxFileSizeMB: number;
  allowMultiple: boolean;
  minFiles?: number;
  maxFiles?: number;
  browserCompatibility: string;
  offlineCompatible: boolean;
  offlineNote?: string;
  engineDependencies: string[];
  status: CapabilityStatus;
  limitations?: string[];
  seoTitle: string;
  seoDescription: string;
  instructions: string[];
  faqs: ToolFaqItem[];
  relatedSlugs: string[];
}

export interface ToolCategoryMeta {
  id: ToolCategoryId;
  name: string;
  description: string;
  href: string;
}
