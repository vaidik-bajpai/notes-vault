import { NextRequest, NextResponse } from "next/server";
import { getFileBuffer } from "@/lib/r2";
import { extractEnglishNotesFromPdf } from "@/lib/gemini";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAuth } from "@/lib/auth";
import {
  isR2Pointer,
  loadNoteMarkdownFromR2,
  saveNoteMarkdownToR2,
} from "@/lib/note-storage";
import { getQuizzesForNote } from "@/lib/quiz-storage";
import { generateMissingQuizzesForNote } from "@/lib/quiz-recovery";
import { isStaleProcessing, isUsableExtractedText } from "@/lib/note-validation";
import { toUserFriendlyApiMessage } from "@/lib/errors";
import type { QuizSize, SavedQuiz } from "@/types/quiz";

export const maxDuration = 120;

// Prevent concurrent extraction runs for the same note within the server instance
const activeExtractions = new Set<string>();

export async function POST(req: NextRequest) {
  const auth = await requireAuth("admin");
  if (auth.response) return auth.response;

  let parsedNoteId: string | undefined;

  try {
    const { noteId, fileKey, fileName } = await req.json();
    parsedNoteId = typeof noteId === "string" ? noteId : undefined;

    if (!noteId || !fileKey) {
      return NextResponse.json(
        { error: "noteId and fileKey are required" },
        { status: 400 }
      );
    }

    if (activeExtractions.has(noteId)) {
      return NextResponse.json(
        { error: "Extraction is already in progress for this slide." },
        { status: 409 }
      );
    }

    const [{ data: existingNote, error: noteErr }, existingQuizzes] = await Promise.all([
      supabaseAdmin
        .from("notes")
        .select("id, title, content, extraction_status, original_slide_url, updated_at")
        .eq("id", noteId)
        .single(),
      getQuizzesForNote(noteId),
    ]);

    if (noteErr || !existingNote) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 });
    }

    if (!existingNote.original_slide_url) {
      return NextResponse.json(
        { error: "No slide PDF is attached to this note." },
        { status: 400 }
      );
    }

    const currentMarkdown = isR2Pointer(existingNote.content)
      ? await loadNoteMarkdownFromR2(existingNote.content)
      : existingNote.content || "";
    const hasExtractedText = isUsableExtractedText(currentMarkdown);

    // Block extraction if valid extracted text already exists (no re-extraction)
    if (existingNote.extraction_status === "completed" && hasExtractedText) {
      return NextResponse.json(
        { error: "Extracted notes already exist for this slide. Re-extraction is disabled." },
        { status: 403 }
      );
    }

    // Block duplicate extraction if a recent processing job is still running
    if (
      existingNote.extraction_status === "processing" &&
      !isStaleProcessing(existingNote.updated_at)
    ) {
      return NextResponse.json(
        { error: "Extraction is already in progress for this slide." },
        { status: 409 }
      );
    }

    activeExtractions.add(noteId);

    // Mark as processing before starting work
    await supabaseAdmin
      .from("notes")
      .update({
        extraction_status: "processing",
        updated_at: new Date().toISOString(),
      })
      .eq("id", noteId);

    // 1. Fetch the PDF buffer from Cloudflare R2 once
    const pdfBuffer = await getFileBuffer(fileKey);

    // 2. Extract comprehensive English Markdown notes from the PDF
    const extractedMarkdown = await extractEnglishNotesFromPdf(
      pdfBuffer,
      fileName || "Lecture Slide"
    );

    // 3. Save extracted Markdown to R2
    const pointer = await saveNoteMarkdownToR2(noteId, extractedMarkdown);

    // 4. Generate any missing quiz tiers (Small, Big, Detailed) from the extracted notes
    const { quizzes: savedQuizzes } = await generateMissingQuizzesForNote({
      noteId,
      noteTitle: existingNote.title || fileName || "Lecture",
      extractedMarkdown,
      existingQuizzes,
      fileName: fileName || undefined,
    });

    // 5. Mark note completed in Supabase
    await supabaseAdmin
      .from("notes")
      .update({
        content: pointer,
        extraction_status: "completed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", noteId);

    return NextResponse.json({
      success: true,
      note: {
        id: noteId,
        content: extractedMarkdown,
        extraction_status: "completed",
      },
      quizzes: savedQuizzes,
    });
  } catch (error: unknown) {
    console.error("Extraction error:", error);
    const friendly = toUserFriendlyApiMessage(
      error,
      "We couldn't extract notes from this slide right now. Please reopen it in a moment to try again."
    );

    try {
      if (parsedNoteId) {
        const failureMarkdown = `> **Note Extraction Paused:** ${friendly}`;
        const pointer = await saveNoteMarkdownToR2(parsedNoteId, failureMarkdown);
        await supabaseAdmin
          .from("notes")
          .update({
            extraction_status: "failed",
            content: pointer,
            updated_at: new Date().toISOString(),
          })
          .eq("id", parsedNoteId);
      }
    } catch {}

    return NextResponse.json({ error: friendly }, { status: 500 });
  } finally {
    if (parsedNoteId) {
      activeExtractions.delete(parsedNoteId);
    }
  }
}
