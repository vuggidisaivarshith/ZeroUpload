/**
 * Parses human-friendly 1-based page range strings like "1-3, 5, 8-10"
 * into 0-based page indices validated against totalPages.
 */
export function parsePageRangesToZeroBased(
  input: string,
  totalPages: number,
  options: { deduplicate?: boolean } = {}
): number[] {
  const { deduplicate = true } = options;
  const trimmed = input.trim().toLowerCase();

  if (!trimmed || trimmed === "all") {
    return Array.from({ length: totalPages }, (_, i) => i);
  }
  if (trimmed === "odd") {
    return Array.from({ length: totalPages }, (_, i) => i).filter(
      (i) => (i + 1) % 2 === 1
    );
  }
  if (trimmed === "even") {
    return Array.from({ length: totalPages }, (_, i) => i).filter(
      (i) => (i + 1) % 2 === 0
    );
  }

  const tokens = trimmed
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    throw new Error("Please enter at least one valid page number or range.");
  }

  const result: number[] = [];
  const seen = new Set<number>();

  const pushPage = (oneBased: number) => {
    if (oneBased < 1 || oneBased > totalPages) {
      throw new Error(
        `Page ${oneBased} is out of range (this PDF has ${totalPages} page${totalPages === 1 ? "" : "s"}).`
      );
    }
    const zeroBased = oneBased - 1;
    if (deduplicate) {
      if (!seen.has(zeroBased)) {
        seen.add(zeroBased);
        result.push(zeroBased);
      }
    } else {
      result.push(zeroBased);
    }
  };

  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      pushPage(Number.parseInt(token, 10));
    } else if (/^\d+\s*-\s*\d+$/.test(token)) {
      const [startStr, endStr] = token.split("-").map((s) => s.trim());
      const start = Number.parseInt(startStr, 10);
      const end = Number.parseInt(endStr, 10);
      if (start <= end) {
        for (let p = start; p <= end; p++) pushPage(p);
      } else {
        for (let p = start; p >= end; p--) pushPage(p);
      }
    } else {
      throw new Error(
        `Invalid page range "${token}". Use formats like "1-3, 5, 8".`
      );
    }
  }

  return result;
}

/**
 * Parses comma-separated range groups for splitting into multiple output PDFs.
 * Example: "1-2, 3-5" -> [[0, 1], [2, 3, 4]]
 */
export function parseSplitGroups(
  input: string,
  totalPages: number
): number[][] {
  const tokens = input
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    throw new Error('Enter page ranges separated by commas, e.g. "1-3, 4-6".');
  }

  return tokens.map((token) =>
    parsePageRangesToZeroBased(token, totalPages, { deduplicate: true })
  );
}
