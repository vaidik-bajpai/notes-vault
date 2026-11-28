import crypto from "node:crypto";
import { generateQuizFromMaterial } from "./gemini";
import { saveQuizzesForNote } from "./quiz-storage";
import type { QuizSize, SavedQuiz } from "@/types/quiz";

export const REQUIRED_QUIZ_TIERS: Array<{ size: QuizSize; label: string }> = [
  { size: "small", label: "Quick" },
  { size: "big", label: "Standard" },
  { size: "detailed", label: "Comprehensive" },
];

const TIER_ORDER: Record<QuizSize, number> = {
  small: 0,
  big: 1,
  detailed: 2,
};

export function getMissingQuizTiers(
  existingQuizzes: SavedQuiz[]
): Array<{ size: QuizSize; label: string }> {
  const presentSizes = new Set(existingQuizzes.map((q) => q.size));
  return REQUIRED_QUIZ_TIERS.filter((tier) => !presentSizes.has(tier.size));
}

/**
 * Generate only the missing quiz tiers (small, big, detailed) from extracted note Markdown
 * and save the merged list in canonical tier order to Cloudflare R2.
 */
export async function generateMissingQuizzesForNote(params: {
  noteId: string;
  noteTitle: string;
  extractedMarkdown: string;
  existingQuizzes: SavedQuiz[];
  fileName?: string;
}): Promise<{ quizzes: SavedQuiz[]; generatedCount: number }> {
  const missingTiers = getMissingQuizTiers(params.existingQuizzes);
  if (missingTiers.length === 0) {
    return { quizzes: params.existingQuizzes, generatedCount: 0 };
  }

  const results = await Promise.allSettled(
    missingTiers.map(async (tier) => {
      const questions = await generateQuizFromMaterial({
        title: params.noteTitle,
        size: tier.size,
        source: "note",
        noteContent: params.extractedMarkdown,
        fileName: params.fileName,
      });

      const quiz: SavedQuiz = {
        id: crypto.randomUUID(),
        noteId: params.noteId,
        title: `${params.noteTitle} — ${tier.label} Quiz`,
        size: tier.size,
        source: "slide",
        questionCount: questions.length,
        createdAt: new Date().toISOString(),
        questions,
      };
      return quiz;
    })
  );

  const newlyGenerated: SavedQuiz[] = results
    .filter((r): r is PromiseFulfilledResult<SavedQuiz> => r.status === "fulfilled")
    .map((r) => r.value);

  if (newlyGenerated.length === 0) {
    return { quizzes: params.existingQuizzes, generatedCount: 0 };
  }

  const merged = [...params.existingQuizzes, ...newlyGenerated].sort(
    (a, b) => (TIER_ORDER[a.size] ?? 99) - (TIER_ORDER[b.size] ?? 99)
  );

  await saveQuizzesForNote(params.noteId, merged);
  return { quizzes: merged, generatedCount: newlyGenerated.length };
}
