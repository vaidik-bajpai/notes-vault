import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { deleteNoteAssetsFromR2, extractSlideKeyFromUrl } from "@/lib/note-storage";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth("admin");
  if (auth.response) return auth.response;

  const { id } = await params;
  if (!id) {
    return NextResponse.json({ error: "Folder id is required" }, { status: 400 });
  }

  const { data: folderNotes } = await supabaseAdmin
    .from("notes")
    .select("id, original_slide_url")
    .eq("folder_id", id);

  const { error } = await supabaseAdmin.from("folders").delete().eq("id", id);
  if (error) {
    console.error("Delete folder error:", error);
    return NextResponse.json(
      { error: "Unable to delete this folder right now. Please try again." },
      { status: 500 }
    );
  }

  for (const note of folderNotes ?? []) {
    let slideKeyToDelete: string | null = null;
    if (note.original_slide_url) {
      const { count } = await supabaseAdmin
        .from("notes")
        .select("id", { count: "exact", head: true })
        .eq("original_slide_url", note.original_slide_url);
      if (!count) {
        slideKeyToDelete = extractSlideKeyFromUrl(note.original_slide_url);
      }
    }
    await deleteNoteAssetsFromR2(note.id, slideKeyToDelete);
  }

  return NextResponse.json({ success: true });
}
