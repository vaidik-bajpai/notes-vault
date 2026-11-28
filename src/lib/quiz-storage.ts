import { deleteFileFromR2, getFileBuffer, uploadBufferToR2 } from "./r2";
import type { SavedQuiz } from "@/types/quiz";

export function getQuizStorageKey(noteId: string): string {
  return `quizzes/${noteId}.json`;
}

/**
 * Load all saved quizzes for a given note from Cloudflare R2.
 */
export async function getQuizzesForNote(noteId: string): Promise<SavedQuiz[]> {
  try {
    const buffer = await getFileBuffer(getQuizStorageKey(noteId));
    const parsed = JSON.parse(buffer.toString("utf8"));
    return Array.isArray(parsed) ? (parsed as SavedQuiz[]) : [];
  } catch {
    return [];
  }
}

/**
 * Save the generated quiz set for a note in a single Cloudflare R2 write.
 */
export async function saveQuizzesForNote(noteId: string, quizzes: SavedQuiz[]): Promise<SavedQuiz[]> {
  await uploadBufferToR2(
    getQuizStorageKey(noteId),
    Buffer.from(JSON.stringify(quizzes), "utf8"),
    "application/json; charset=utf-8"
  );
  return quizzes;
}

/**
 * Prepend and persist a quiz for a note as compact JSON in Cloudflare R2.
 */
export async function saveQuizForNote(quiz: SavedQuiz): Promise<SavedQuiz[]> {
  const existing = await getQuizzesForNote(quiz.noteId);
  const updated = [quiz, ...existing.filter((q) => q.id !== quiz.id)];
  await uploadBufferToR2(
    getQuizStorageKey(quiz.noteId),
    Buffer.from(JSON.stringify(updated), "utf8"),
    "application/json; charset=utf-8"
  );
  return updated;
}

/**
 * Delete a single saved quiz for a note from Cloudflare R2.
 */
export async function deleteQuizForNote(noteId: string, quizId: string): Promise<void> {
  const existing = await getQuizzesForNote(noteId);
  const filtered = existing.filter((q) => q.id !== quizId);
  if (filtered.length === 0) {
    await deleteFileFromR2(getQuizStorageKey(noteId)).catch(() => {});
    return;
  }
  await uploadBufferToR2(
    getQuizStorageKey(noteId),
    Buffer.from(JSON.stringify(filtered), "utf8"),
    "application/json; charset=utf-8"
  );
}
