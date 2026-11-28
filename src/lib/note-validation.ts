const NON_EXTRACTED_PREFIXES = [
  "> **Processing slide deck",
  "> **Extracting notes from slide deck",
  "> **Extraction Failed:",
  "> **Note Extraction Paused:",
  "> **Extraction Error",
  "> ⚠️",
  "> ⏳",
  "> 📄 **Recovered from Cloudflare R2",
];

/**
 * Returns true only when note content contains actual non-empty extracted/authored text
 * (not an empty string, loading placeholder, or extraction error banner).
 */
export function isUsableExtractedText(content: string | null | undefined): boolean {
  const trimmed = (content || "").trim();
  if (!trimmed) return false;
  return !NON_EXTRACTED_PREFIXES.some((prefix) => trimmed.startsWith(prefix));
}

const STALE_PROCESSING_MS = 2 * 60 * 1000;

export function isStaleProcessing(updatedAt: string | null | undefined): boolean {
  if (!updatedAt) return true;
  const ts = Date.parse(updatedAt);
  if (Number.isNaN(ts)) return true;
  return Date.now() - ts >= STALE_PROCESSING_MS;
}
