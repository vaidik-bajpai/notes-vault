import fs from "fs";
import path from "path";
import type { QuizDifficulty, QuizQuestion, QuizSize, QuizSource } from "@/types/quiz";

const CANDIDATE_MODELS = [
  "gemini-3-flash-preview",
  "gemini-3.1-flash-lite",
  "gemini-3.8-flash",
  "gemini-flash-latest",
];

function getGeminiApiKey(): string {
  try {
    const envPath = path.join(process.cwd(), ".env.local");
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, "utf-8");
      const match = content.match(/^GEMINI_API_KEY=(.+)$/m);
      if (match && match[1]) {
        const fileKey = match[1].trim();
        if (
          fileKey &&
          !fileKey.includes("placeholder") &&
          !fileKey.includes("your_key_here")
        ) {
          return fileKey;
        }
      }
    }
  } catch {}

  return (process.env.GEMINI_API_KEY || "").trim();
}

type GeminiPart =
  | { text: string }
  | { inline_data: { mime_type: string; data: string } };

async function callGeminiWithFallback(
  parts: GeminiPart[],
  generationConfig?: Record<string, unknown>,
  systemInstruction?: string
): Promise<string> {
  const apiKey = getGeminiApiKey();
  if (!apiKey || apiKey.includes("placeholder")) {
    throw new Error("Gemini API key is not configured on the server.");
  }

  let lastError: Error | null = null;

  for (const model of CANDIDATE_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

      const payload: Record<string, unknown> = {
        contents: [{ parts }],
      };
      if (systemInstruction) {
        payload.systemInstruction = { parts: [{ text: systemInstruction }] };
      }
      if (generationConfig) {
        payload.generationConfig = generationConfig;
      }

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        const partsList = data?.candidates?.[0]?.content?.parts;
        const text = Array.isArray(partsList)
          ? partsList
              .filter(
                (p: { thought?: boolean; text?: string }) =>
                  !p?.thought && typeof p?.text === "string"
              )
              .map((p: { text: string }) => p.text)
              .join("")
          : "";
        if (text) {
          return text;
        }
      }

      const errText = await res.text();
      console.warn(`Model ${model} returned HTTP ${res.status}:`, errText);
      lastError = new Error(`HTTP ${res.status}: ${errText}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`Failed to generate with ${model}:`, message);
      lastError = err instanceof Error ? err : new Error(message);
    }
  }

  throw new Error(
    lastError?.message ||
      "Language model service is currently unavailable. Please retry shortly."
  );
}

/**
 * Convert a bilingual PDF slide deck into clean English Markdown notes.
 */
export async function extractEnglishNotesFromPdf(
  pdfBuffer: Buffer,
  fileName: string
): Promise<string> {
  const prompt = `
You are an expert academic tutor and lecture note synthesizer.
You have been provided with a lecture slide deck in PDF format named "${fileName}".
These slides contain a mixture of Hindi (Devanagari script or Hinglish) and English, as well as digital text, diagrams, formulas, and instructor handwritten notes.

Convert this lecture slide deck into comprehensive, high-quality, pure English study notes formatted in Markdown.

Follow these strict instructions:
1. Language & Translation:
   - Retain all English academic and technical content.
   - Translate all Hindi explanations, notes, and remarks into fluent, natural academic English.
   - Retain technical terminology, scientific definitions, and standard acronyms in English.

2. Handwritten Content:
   - Carefully decipher handwritten notes, pencil annotations, margins, and scribbles.
   - Translate any handwritten Hindi into English.
   - Place these under a clear blockquote: "> **Instructor Annotation:** ..."
   - If any handwritten text or equation is ambiguous or partially cut off, note it with:
     "> *[Unclear handwriting on slide — verify against original slide]*"

3. Formulas & Mathematics:
   - Format all mathematical formulas, chemical equations, and variables in LaTeX (\`$...$\` inline, \`$$...$$\` display).

4. Structure & Formatting:
   - Start with a Title (\`# Topic Name\`) and a concise 2-3 sentence summary.
   - Organize logically by section or lecture flow (\`##\`, \`###\`).
   - Preserve every distinct fact, date, name, number, table row, definition, formula, comparison, and handwritten annotation from the slides so nothing is omitted.
   - Use bullet lists, bold key terms, and Markdown tables for comparisons or data.
   - End with a "**Key Takeaways & Exam Points**" section.

Output ONLY the Markdown notes without introductory or concluding commentary.
`;

  return callGeminiWithFallback([
    { text: prompt },
    {
      inline_data: {
        mime_type: "application/pdf",
        data: pdfBuffer.toString("base64"),
      },
    },
  ]);
}

const QUIZ_SIZE_INSTRUCTIONS: Record<QuizSize, { label: string; promptRule: string; maxTokens: number }> = {
  small: {
    label: "10",
    promptRule:
      "Generate up to 10 (aim for 10 if the source has enough facts) high-yield multiple-choice questions strictly from the provided source material.",
    maxTokens: 4096,
  },
  big: {
    label: "25",
    promptRule:
      "Generate 22 to 28 (aim for 25 if the source has enough facts) thorough multiple-choice questions strictly from the provided source material, covering its definitions, formulas, tables, comparisons, and instructor annotations.",
    maxTokens: 8192,
  },
  detailed: {
    label: "45+",
    promptRule:
      "Generate an exhaustive, non-overlapping bank of 40 to 50 multiple-choice questions strictly grounded in the provided source (covering every distinct fact, date, name, number, table row, definition, formula, comparison, and annotation present in the source without inventing outside facts; only produce fewer if the entire source truly contains fewer than 40 distinct testable points).",
    maxTokens: 16384,
  },
};

function sanitizeQuizQuestions(raw: unknown): QuizQuestion[] {
  if (!Array.isArray(raw)) return [];
  const validDifficulties = new Set<QuizDifficulty>(["recall", "conceptual", "application"]);

  const questions: QuizQuestion[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i] as Record<string, unknown> | null;
    if (!item || typeof item !== "object") continue;

    const questionText = typeof item.question === "string" ? item.question.trim() : "";
    const explanation = typeof item.explanation === "string" ? item.explanation.trim() : "";
    const optionsRaw = Array.isArray(item.options)
      ? item.options.filter((o): o is string => typeof o === "string" && o.trim().length > 0).map((o) => o.trim())
      : [];

    const correctIndex =
      typeof item.correctIndex === "number" &&
      Number.isInteger(item.correctIndex) &&
      item.correctIndex >= 0 &&
      item.correctIndex < 4
        ? item.correctIndex
        : -1;

    if (!questionText || optionsRaw.length !== 4 || correctIndex === -1) {
      continue;
    }

    const difficulty =
      typeof item.difficulty === "string" && validDifficulties.has(item.difficulty as QuizDifficulty)
        ? (item.difficulty as QuizDifficulty)
        : "conceptual";

    questions.push({
      id: `q-${i + 1}-${Math.random().toString(36).slice(2, 7)}`,
      question: questionText,
      options: optionsRaw as [string, string, string, string],
      correctIndex,
      explanation: explanation || "Verified directly from the provided slide/notes.",
      sourceRef:
        typeof item.sourceRef === "string" && item.sourceRef.trim()
          ? item.sourceRef.trim()
          : undefined,
      topic: typeof item.topic === "string" && item.topic.trim() ? item.topic.trim() : undefined,
      difficulty,
    });
  }

  return questions;
}

/**
 * Generate a strictly source-grounded multiple-choice quiz from note Markdown, slide PDF, or both.
 */
export async function generateQuizFromMaterial(params: {
  title: string;
  size: QuizSize;
  source: QuizSource;
  noteContent?: string;
  pdfBuffer?: Buffer;
  fileName?: string;
}): Promise<QuizQuestion[]> {
  const spec = QUIZ_SIZE_INSTRUCTIONS[params.size];

  const systemInstruction =
    "You are a strict closed-book academic examiner. You must ONLY ask questions about facts, definitions, formulas, figures, tables, dates, comparisons, and handwritten annotations explicitly present in the provided Note Markdown and/or Slide PDF. Never include external facts, related syllabus trivia, or outside textbook details not written or shown in the provided source.";

  const prompt = `
Create a strictly source-grounded multiple-choice quiz for "${params.title}".
Source mode: ${params.source}.
Requirement: ${spec.promptRule}

Strict Grounding Rules:
1. EVERY question and its correct answer MUST come directly from information explicitly written, drawn, or annotated inside the provided ${params.source === "slide" ? "Slide PDF" : params.source === "note" ? "Study Note Markdown" : "Study Note Markdown and Slide PDF"}.
2. DO NOT bring in outside facts from similar topics or general background knowledge (even if true for the broader subject). If a detail is not in the provided material, do not ask about it.
3. For each question, fill "sourceRef" with the exact slide number/heading or note section where that fact appears (e.g., "Slide 6 — Constituent Assembly" or "Note §3 — Scarcity").
4. Every question must have 4 plausible, distinct options. Distractors must be clearly false according to the provided material.
5. Preserve mathematical notation in LaTeX ($...$) when formulas appear, and translate any Hindi slide text into clear academic English.
6. Provide a concise 1-2 sentence explanation citing what the slide/note states.
${params.noteContent ? `\n--- STUDY NOTE MARKDOWN ---\n${params.noteContent.slice(0, 60000)}\n` : ""}
`;

  const parts: GeminiPart[] = [{ text: prompt }];
  if (params.pdfBuffer) {
    parts.push({
      inline_data: {
        mime_type: "application/pdf",
        data: params.pdfBuffer.toString("base64"),
      },
    });
  }

  const responseText = await callGeminiWithFallback(
    parts,
    {
      temperature: 0.1,
      maxOutputTokens: spec.maxTokens,
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          questions: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                question: { type: "STRING" },
                options: {
                  type: "ARRAY",
                  items: { type: "STRING" },
                },
                correctIndex: { type: "INTEGER" },
                explanation: { type: "STRING" },
                sourceRef: { type: "STRING" },
                topic: { type: "STRING" },
                difficulty: {
                  type: "STRING",
                  enum: ["recall", "conceptual", "application"],
                },
              },
              required: ["question", "options", "correctIndex", "explanation", "sourceRef"],
            },
          },
        },
        required: ["questions"],
      },
    },
    systemInstruction
  );

  const parsed = JSON.parse(responseText) as { questions?: unknown };
  const questions = sanitizeQuizQuestions(parsed?.questions);

  if (questions.length === 0) {
    throw new Error("Could not generate valid quiz questions from this material.");
  }

  return questions;
}
