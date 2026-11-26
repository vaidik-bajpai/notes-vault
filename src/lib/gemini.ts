import fs from "fs";
import path from "path";

function getGeminiApiKey(): string {
  // Check if .env.local on disk has the user-configured key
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

/**
 * Multi-model resilient Gemini PDF extraction client
 * Supports both legacy 'AIzaSy...' keys and modern 'AQ....' Google AI Studio keys.
 */
export async function extractEnglishNotesFromPdf(
  pdfBuffer: Buffer,
  fileName: string
): Promise<string> {
  const apiKey = getGeminiApiKey();
  console.log("extractEnglishNotesFromPdf called with apiKey prefix:", apiKey.substring(0, 10), "length:", apiKey.length);

  if (!apiKey || apiKey.includes("placeholder")) {
    throw new Error(
      "GEMINI_API_KEY is not set in .env.local. Please add your API key from https://aistudio.google.com/"
    );
  }

  const base64Pdf = pdfBuffer.toString("base64");

  const prompt = `
You are an expert academic tutor and lecture note synthesizer.
You have been provided with a lecture slide deck in PDF format named "${fileName}".
These slides contain a mixture of Hindi (Devanagari script or Hinglish) and English, as well as digital text, diagrams, formulas, and teacher's handwritten notes.

Your task is to convert this lecture slide deck into comprehensive, high-quality, pure English study notes formatted in Markdown.

Follow these strict instructions:
1. **Language & Translation**:
   - Extract and retain all English academic and technical content.
   - Translate all Hindi explanations, notes, and remarks into fluent, grammatically correct, natural English.
   - Retain technical terminology, scientific definitions, and standard acronyms in their original English form.

2. **Handwritten Content**:
   - Carefully decipher any handwritten notes, pencil annotations, margins, or scribbles left by the instructor.
   - Translate any handwritten Hindi into English.
   - Place these under a clear section or callout: "> **Instructor's Note / Annotation:** ..."
   - If any handwritten text or equation is ambiguous or partially cut off, explicitly insert a warning:
     "> ⚠️ *[Unclear handwriting on slide - please verify with original slide]*"

3. **Formulas & Mathematics**:
   - Convert all mathematical formulas, chemical equations, and variables into clean LaTeX notation (use \`$...$\` for inline and \`$$...$$\` for block equations).

4. **Structure & Formatting**:
   - Start with a clear Title (\`# Topic Name\`) and a 2-3 sentence Executive Summary.
   - Break down the lecture slide-by-slide or concept-by-concept into logical headings (\`##\`, \`###\`).
   - Use bullet points, bold key phrases, and Markdown tables where comparisons or data are presented.
   - Conclude with a "**Key Takeaways / Exam Tips**" section highlighting crucial points for competitive exams.

Output ONLY the structured Markdown notes. Do not include conversational introductory or concluding remarks.
`;

  // Candidate models in priority order (gemini-3-flash-preview, gemini-3.8-flash, etc.)
  const candidateModels = [
    "gemini-3-flash-preview",
    "gemini-3.1-flash-lite",
    "gemini-3.8-flash",
    "gemini-flash-latest",
  ];

  let lastError: any = null;

  for (const model of candidateModels) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

      const payload = {
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: "application/pdf",
                  data: base64Pdf,
                },
              },
            ],
          },
        ],
      };

      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        const text =
          data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        if (text) {
          return text;
        }
      }

      const errText = await res.text();
      console.warn(`Model ${model} returned HTTP ${res.status}:`, errText);
      lastError = new Error(`HTTP ${res.status}: ${errText}`);
    } catch (err: any) {
      console.warn(`Failed to generate with ${model}:`, err.message);
      lastError = err;
    }
  }

  throw new Error(
    lastError?.message ||
      "All Gemini models were unavailable. Please retry in a few moments."
  );
}
