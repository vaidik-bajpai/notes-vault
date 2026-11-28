import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getQuizzesForNote } from "@/lib/quiz-storage";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.response) return auth.response;

  const noteId = req.nextUrl.searchParams.get("noteId")?.trim();
  if (!noteId) {
    return NextResponse.json({ error: "noteId is required" }, { status: 400 });
  }

  const quizzes = await getQuizzesForNote(noteId);
  return NextResponse.json(
    { quizzes },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST() {
  return NextResponse.json(
    { error: "Manual quiz creation is disabled. Quizzes are generated once on slide upload." },
    { status: 403 }
  );
}
