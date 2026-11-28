export type QuizSize = "small" | "big" | "detailed";
export type QuizSource = "note" | "slide" | "both";
export type QuizDifficulty = "recall" | "conceptual" | "application";

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  sourceRef?: string;
  topic?: string;
  difficulty?: QuizDifficulty;
}

export interface SavedQuiz {
  id: string;
  noteId: string;
  title: string;
  size: QuizSize;
  source: QuizSource;
  questionCount: number;
  createdAt: string;
  questions: QuizQuestion[];
}

function fisherYatesShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Return a copy of a saved quiz with both question order and each question's options shuffled.
 */
export function shuffleQuizForAttempt(quiz: SavedQuiz): SavedQuiz {
  const shuffledQuestions = fisherYatesShuffle(quiz.questions).map((q) => {
    const indexedOptions = q.options.map((text, idx) => ({
      text,
      isCorrect: idx === q.correctIndex,
    }));
    const shuffledOptions = fisherYatesShuffle(indexedOptions);
    const newCorrectIndex = shuffledOptions.findIndex((opt) => opt.isCorrect);

    return {
      ...q,
      options: shuffledOptions.map((opt) => opt.text) as [string, string, string, string],
      correctIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
    };
  });

  return {
    ...quiz,
    questions: shuffledQuestions,
  };
}
