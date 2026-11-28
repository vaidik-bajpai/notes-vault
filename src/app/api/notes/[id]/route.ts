import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  deleteNoteAssetsFromR2,
  extractSlideKeyFromUrl,
  isR2Pointer,
  loadNoteMarkdownFromR2,
  saveNoteMarkdownToR2,
} from "@/lib/note-storage";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.response) return auth.response;

  const { id } = await params;
  if (!id) {
    return NextResponse.json({ error: "Note id is required" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("notes")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "Note not found" },
      { status: error?.code === "PGRST116" ? 404 : 500 }
    );
  }

  const content = isR2Pointer(data.content)
    ? await loadNoteMarkdownFromR2(data.content)
    : data.content;

  return NextResponse.json({
    note: {
      ...data,
      content,
      content_in_r2: false,
    },
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth("admin");
  if (auth.response) return auth.response;

  const { id } = await params;
  if (!id) {
    return NextResponse.json({ error: "Note id is required" }, { status: 400 });
  }

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    let updatedMarkdown: string | undefined;

    if (typeof body.title === "string") updates.title = body.title;
    if (typeof body.content === "string") {
      updatedMarkdown = body.content;
      updates.content = await saveNoteMarkdownToR2(id, body.content);
    }
    if (body.folder_id === null || typeof body.folder_id === "string") {
      updates.folder_id = body.folder_id;
    }
    if (
      typeof body.extraction_status === "string" &&
      ["pending", "processing", "completed", "failed", "none"].includes(body.extraction_status)
    ) {
      updates.extraction_status = body.extraction_status;
    }

    const { data, error } = await supabaseAdmin
      .from("notes")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Note not found", code: error?.code },
        { status: 500 }
      );
    }

    const resolvedContent =
      updatedMarkdown !== undefined
        ? updatedMarkdown
        : isR2Pointer(data.content)
          ? await loadNoteMarkdownFromR2(data.content)
          : data.content;

    return NextResponse.json({
      note: {
        ...data,
        content: resolvedContent,
        content_in_r2: false,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update note";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth("admin");
  if (auth.response) return auth.response;

  const { id } = await params;
  if (!id) {
    return NextResponse.json({ error: "Note id is required" }, { status: 400 });
  }

  const { data: existing } = await supabaseAdmin
    .from("notes")
    .select("original_slide_url")
    .eq("id", id)
    .single();

  const { error } = await supabaseAdmin.from("notes").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: 500 });
  }

  // Only delete the PDF from R2 if no other note still references the same slide URL
  let slideKeyToDelete: string | null = null;
  if (existing?.original_slide_url) {
    const { count } = await supabaseAdmin
      .from("notes")
      .select("id", { count: "exact", head: true })
      .eq("original_slide_url", existing.original_slide_url);
    if (!count) {
      slideKeyToDelete = extractSlideKeyFromUrl(existing.original_slide_url);
    }
  }

  await deleteNoteAssetsFromR2(id, slideKeyToDelete);

  return NextResponse.json({ success: true });
}
