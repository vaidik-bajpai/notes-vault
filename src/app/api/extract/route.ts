import { NextRequest, NextResponse } from "next/server";
import { getFileBuffer } from "@/lib/r2";
import { extractEnglishNotesFromPdf } from "@/lib/gemini";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const maxDuration = 60; // Allow up to 60 seconds for LLM multimodal processing

export async function POST(req: NextRequest) {
  try {
    const { noteId, fileKey, fileName } = await req.json();

    if (!noteId || !fileKey) {
      return NextResponse.json(
        { error: "noteId and fileKey are required" },
        { status: 400 }
      );
    }

    // 1. Try to set status to processing (tolerant if Supabase is still placeholder)
    try {
      await supabaseAdmin
        .from("notes")
        .update({
          extraction_status: "processing",
          updated_at: new Date().toISOString(),
        })
        .eq("id", noteId);
    } catch (e) {
      // Ignore Supabase placeholder error
    }

    // 2. Fetch the PDF buffer from Cloudflare R2
    const pdfBuffer = await getFileBuffer(fileKey);

    // 3. Send to Gemini for multimodal extraction & translation
    const extractedMarkdown = await extractEnglishNotesFromPdf(
      pdfBuffer,
      fileName || "Lecture Slide"
    );

    // 4. Try to update note in Supabase
    try {
      await supabaseAdmin
        .from("notes")
        .update({
          content: extractedMarkdown,
          extraction_status: "completed",
          updated_at: new Date().toISOString(),
        })
        .eq("id", noteId);
    } catch (e) {
      // Ignore Supabase placeholder error
    }

    return NextResponse.json({
      success: true,
      note: {
        id: noteId,
        content: extractedMarkdown,
        extraction_status: "completed",
      },
    });
  } catch (error: any) {
    console.error("Extraction error:", error);

    // Mark as failed if noteId is available
    try {
      const body = await req.json().catch(() => ({}));
      if (body?.noteId) {
        await supabaseAdmin
          .from("notes")
          .update({
            extraction_status: "failed",
            content: `> ⚠️ **Extraction Error**: ${error?.message || "Failed to extract content"}. You can manually type your notes or retry extraction.`,
            updated_at: new Date().toISOString(),
          })
          .eq("id", body.noteId);
      }
    } catch {}

    return NextResponse.json(
      { error: error?.message || "Failed to extract content" },
      { status: 500 }
    );
  }
}
