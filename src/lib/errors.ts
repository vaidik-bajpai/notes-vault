const MAX_PDF_BYTES = 50 * 1024 * 1024; // 50 MB
export { MAX_PDF_BYTES };

/**
 * Convert technical server/provider errors into clear, plain-language messages for users.
 */
export function toUserFriendlyApiMessage(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err || "");
  const lower = raw.toLowerCase();

  if (lower.includes("429") || lower.includes("quota") || lower.includes("rate")) {
    return "The AI service is temporarily busy. Please wait a moment and try again.";
  }
  if (lower.includes("timeout") || lower.includes("timed out") || lower.includes("aborted")) {
    return "This took longer than expected. Please try again with a smaller file or wait a moment.";
  }
  if (lower.includes("pgrst205") || lower.includes("schema cache")) {
    return "Your workspace storage is still being set up. Please try again shortly.";
  }
  if (lower.includes("network") || lower.includes("enotfound") || lower.includes("fetch failed")) {
    return "Could not reach the storage service. Please check your connection and try again.";
  }

  return fallback;
}
