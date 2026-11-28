import { NextRequest, NextResponse } from "next/server";
import { uploadBufferToR2 } from "@/lib/r2";
import { requireAuth } from "@/lib/auth";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const auth = await requireAuth("admin");
  if (auth.response) return auth.response;

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const fileKey = `slides/${Date.now()}-${cleanName}`;
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    await uploadBufferToR2(
      fileKey,
      buffer,
      file.type || "application/pdf"
    );
    const viewUrl = `/api/pdf/${fileKey}`;

    return NextResponse.json({
      fileKey,
      viewUrl,
      fileName: file.name,
      fileSize: file.size,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to upload file to R2";
    console.error("Direct server upload error:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
