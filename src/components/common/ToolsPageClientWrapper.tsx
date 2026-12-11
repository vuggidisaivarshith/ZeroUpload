"use client";

import { useSearchParams } from "next/navigation";
import { ToolDirectoryClient } from "./ToolDirectoryClient";

export function ToolsPageClientWrapper() {
  const params = useSearchParams();
  const initialCategory = params.get("category") || "all";
  return (
    <ToolDirectoryClient
      key={initialCategory}
      initialCategory={initialCategory}
    />
  );
}
