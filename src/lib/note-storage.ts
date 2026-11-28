import { deleteFileFromR2, getFileBuffer, uploadBufferToR2 } from "./r2";

export const R2_NOTE_PREFIX = "r2://";

export function getNoteMarkdownKey(noteId: string): string {
  return `notes/${noteId}.md`;
}

export function toR2Pointer(noteId: string): string {
  return `${R2_NOTE_PREFIX}${getNoteMarkdownKey(noteId)}`;
}

export function isR2Pointer(content: string | null | undefined): boolean {
  return typeof content === "string" && content.startsWith(R2_NOTE_PREFIX);
}

/**
 * Store note Markdown content in Cloudflare R2 and return its compact Supabase pointer.
 */
export async function saveNoteMarkdownToR2(noteId: string, markdown: string): Promise<string> {
  const key = getNoteMarkdownKey(noteId);
  await uploadBufferToR2(key, Buffer.from(markdown, "utf8"), "text/markdown; charset=utf-8");
  return toR2Pointer(noteId);
}

/**
 * Load note Markdown content from Cloudflare R2 given an r2:// pointer or key.
 */
export async function loadNoteMarkdownFromR2(pointerOrKey: string): Promise<string> {
  const key = pointerOrKey.startsWith(R2_NOTE_PREFIX)
    ? pointerOrKey.slice(R2_NOTE_PREFIX.length)
    : pointerOrKey;
  try {
    const buffer = await getFileBuffer(key);
    return buffer.toString("utf8");
  } catch {
    return "";
  }
}

export function extractSlideKeyFromUrl(slideUrl: string | null | undefined): string | null {
  if (!slideUrl) return null;
  const marker = "/api/pdf/";
  const idx = slideUrl.indexOf(marker);
  if (idx !== -1) {
    return slideUrl.slice(idx + marker.length).split("?")[0] || null;
  }
  return null;
}

/**
 * Clean up note Markdown, saved quizzes, (and unreferenced slide PDF) from Cloudflare R2.
 */
export async function deleteNoteAssetsFromR2(
  noteId: string,
  slideKeyToDelete: string | null = null
): Promise<void> {
  await deleteFileFromR2(getNoteMarkdownKey(noteId)).catch(() => {});
  await deleteFileFromR2(`quizzes/${noteId}.json`).catch(() => {});
  if (slideKeyToDelete) {
    await deleteFileFromR2(slideKeyToDelete).catch(() => {});
  }
}
