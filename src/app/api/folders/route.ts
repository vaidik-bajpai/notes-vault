import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET() {
  const auth = await requireAuth();
  if (auth.response) return auth.response;

  const { data, error } = await supabaseAdmin
    .from("folders")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Folders list error:", error);
    const status = error.code === "PGRST205" ? 503 : 500;
    const message =
      status === 503
        ? "Your workspace is still being set up. Please try again shortly."
        : "Unable to load folders right now. Please refresh the page.";
    return NextResponse.json({ error: message, code: error.code }, { status });
  }

  return NextResponse.json({ folders: data ?? [] });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth("admin");
  if (auth.response) return auth.response;

  try {
    const body = await req.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const parentId = typeof body?.parent_id === "string" ? body.parent_id : null;

    if (!name) {
      return NextResponse.json({ error: "Please enter a folder name." }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("folders")
      .insert([{ name, parent_id: parentId }])
      .select("*")
      .single();

    if (error) {
      console.error("Create folder error:", error);
      return NextResponse.json(
        { error: "Unable to create the folder right now. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({ folder: data }, { status: 201 });
  } catch (err: unknown) {
    console.error("Create folder exception:", err);
    return NextResponse.json(
      { error: "Unable to create the folder right now. Please try again." },
      { status: 500 }
    );
  }
}
