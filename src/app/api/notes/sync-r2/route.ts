import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { listFilesInR2 } from "@/lib/r2";
import { supabaseAdmin } from "@/lib/supabase/admin";

function formatTitleFromKey(key: string): string {
  const base = key.split("/").pop() || key;
  const withoutTimestamp = base.replace(/^\d{10,}-/, "");
  return withoutTimestamp
    .replace(/\.pdf$/i, "")
    .replace(/[-_]+/g, " ")
    .trim() || "Imported Lecture Slide";
}

function formatFileNameFromKey(key: string): string {
  const base = key.split("/").pop() || key;
  return base.replace(/^\d{10,}-/, "") || base;
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth("admin");
  if (auth.response) return auth.response;

  try {
    const body = await req.json().catch(() => ({}));
    const folderId = typeof body?.folder_id === "string" ? body.folder_id : null;

    const [r2Files, existingRes] = await Promise.all([
      listFilesInR2("slides/"),
      supabaseAdmin.from("notes").select("original_slide_url, original_file_name"),
    ]);

    if (existingRes.error) {
      const status = existingRes.error.code === "PGRST205" ? 503 : 500;
      return NextResponse.json(
        { error: existingRes.error.message, code: existingRes.error.code },
        { status }
      );
    }

    const existingUrls = new Set(
      (existingRes.data ?? [])
        .map((n) => n.original_slide_url)
        .filter((u): u is string => Boolean(u))
    );

    const toInsert = r2Files
      .filter((file) => {
        const proxyUrl = `/api/pdf/${file.key}`;
        if (existingUrls.has(proxyUrl)) return false;
        for (const existingUrl of existingUrls) {
          if (existingUrl.includes(file.key)) return false;
        }
        return true;
      })
      .map((file) => ({
        folder_id: folderId,
        title: formatTitleFromKey(file.key),
        content:
          "> 📄 **Recovered from Cloudflare R2 storage.**\n> Click **Extract with Gemini** above to generate English study notes from this slide deck.",
        original_slide_url: `/api/pdf/${file.key}`,
        original_file_name: formatFileNameFromKey(file.key),
        file_size: file.size,
        extraction_status: "pending" as const,
      }));

    if (toInsert.length === 0) {
      return NextResponse.json({ importedCount: 0, notes: [] });
    }

    const { data: inserted, error: insertError } = await supabaseAdmin
      .from("notes")
      .insert(toInsert)
      .select("*");

    if (insertError) {
      return NextResponse.json(
        { error: insertError.message, code: insertError.code },
        { status: 500 }
      );
    }

    return NextResponse.json({
      importedCount: inserted?.length ?? 0,
      notes: inserted ?? [],
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to sync R2 files";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
