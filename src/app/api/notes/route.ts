import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isR2Pointer, saveNoteMarkdownToR2 } from "@/lib/note-storage";

export async function GET() {
  const auth = await requireAuth();
  if (auth.response) return auth.response;

  const { data, error } = await supabaseAdmin
    .from("notes")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Notes list error:", error);
    const status = error.code === "PGRST205" ? 503 : 500;
    const message =
      status === 503
        ? "Your workspace is still being set up. Please try again shortly."
        : "Unable to load your notes right now. Please refresh the page.";
    return NextResponse.json({ error: message, code: error.code }, { status });
  }

  const notes = (data ?? []).map((row) => {
    const remote = isR2Pointer(row.content);
    return {
      ...row,
      content: remote ? "" : row.content,
      content_in_r2: remote,
    };
  });

  return NextResponse.json({ notes });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth("admin");
  if (auth.response) return auth.response;

  try {
    const body = await req.json().catch(() => null);
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    if (!title) {
      return NextResponse.json({ error: "Note title is required" }, { status: 400 });
    }

    const allowedStatuses = new Set(["pending", "processing", "completed", "failed", "none"]);
    const extractionStatus =
      typeof body?.extraction_status === "string" && allowedStatuses.has(body.extraction_status)
        ? body.extraction_status
        : "none";

    const rawContent = typeof body?.content === "string" ? body.content : "";

    const payload = {
      title,
      folder_id: typeof body?.folder_id === "string" ? body.folder_id : null,
      content: "",
      original_slide_url:
        typeof body?.original_slide_url === "string" ? body.original_slide_url : null,
      original_file_name:
        typeof body?.original_file_name === "string" ? body.original_file_name : null,
      file_size: typeof body?.file_size === "number" ? body.file_size : null,
      extraction_status: extractionStatus,
    };

    const { data: created, error } = await supabaseAdmin
      .from("notes")
      .insert([payload])
      .select("*")
      .single();

    if (error || !created) {
      console.error("Create note error:", error);
      return NextResponse.json(
        { error: "Unable to save your new note right now. Please try again." },
        { status: 500 }
      );
    }

    // Store note Markdown in R2 so Supabase only holds compact metadata
    const pointer = await saveNoteMarkdownToR2(created.id, rawContent);
    await supabaseAdmin
      .from("notes")
      .update({ content: pointer })
      .eq("id", created.id);

    return NextResponse.json(
      {
        note: {
          ...created,
          content: rawContent,
          content_in_r2: false,
        },
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error("Create note exception:", err);
    return NextResponse.json(
      { error: "Unable to save your new note right now. Please try again." },
      { status: 500 }
    );
  }
}
