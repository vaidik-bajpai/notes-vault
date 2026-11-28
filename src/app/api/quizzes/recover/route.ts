import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isR2Pointer, loadNoteMarkdownFromR2 } from "@/lib/note-storage";
import { getQuizzesForNote } from "@/lib/quiz-storage";
import {
  generateMissingQuizzesForNote,
  getMissingQuizTiers,
} from "@/lib/quiz-recovery";
import { isUsableExtractedText } from "@/lib/note-validation";
import { toUserFriendlyApiMessage } from "@/lib/errors";

export const maxDuration = 120;

const activeQuizRecoveries = new Set<string>();

export async function POST(req: NextRequest) {
  const auth = await requireAuth("admin");
  if (auth.response) return auth.response;

  let parsedNoteId: string | undefined;

  try {
    const body = await req.json().catch(() => null);
    const noteId = typeof body?.noteId === "string" ? body.noteId.trim() : "";
    parsedNoteId = noteId || undefined;

    if (!noteId) {
      return NextResponse.json({ error: "noteId is required" }, { status: 400 });
    }

    if (activeQuizRecoveries.has(noteId)) {
      return NextResponse.json(
        { error: "Quiz recovery is already running for this note." },
        { status: 409 }
      );
    }

    const [{ data: note, error: noteErr }, existingQuizzes] = await Promise.all([
      supabaseAdmin
        .from("notes")
        .select("id, title, content, extraction_status, original_file_name")
        .eq("id", noteId)
        .single(),
      getQuizzesForNote(noteId),
    ]);

    if (noteErr || !note) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 });
    }

    const missingTiers = getMissingQuizTiers(existingQuizzes);
    if (missingTiers.length === 0) {
      return NextResponse.json({
        quizzes: existingQuizzes,
        recoveredCount: 0,
      });
    }

    const markdown = isR2Pointer(note.content)
      ? await loadNoteMarkdownFromR2(note.content)
      : note.content || "";

    if (note.extraction_status !== "completed" || !isUsableExtractedText(markdown)) {
      return NextResponse.json(
        { error: "Extracted note text is not available yet for quiz recovery." },
        { status: 400 }
      );
    }

    activeQuizRecoveries.add(noteId);

    const { quizzes, generatedCount } = await generateMissingQuizzesForNote({
      noteId,
      noteTitle: note.title || note.original_file_name || "Lecture",
      extractedMarkdown: markdown,
      existingQuizzes,
      fileName: note.original_file_name || undefined,
    });

    return NextResponse.json({
      quizzes,
      recoveredCount: generatedCount,
    });
  } catch (err: unknown) {
    console.error("Quiz recovery exception:", err);
    return NextResponse.json(
      {
        error: toUserFriendlyApiMessage(
          err,
          "Some quizzes couldn't be generated right now. Please reopen this slide shortly."
        ),
      },
      { status: 500 }
    );
  } finally {
    if (parsedNoteId) {
      activeQuizRecoveries.delete(parsedNoteId);
    }
  }
}
