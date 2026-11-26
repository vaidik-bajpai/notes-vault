import { NextRequest, NextResponse } from "next/server";
import { uploadBufferToR2 } from "@/lib/r2";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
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

    const { viewUrl } = await uploadBufferToR2(
      fileKey,
      buffer,
      file.type || "application/pdf"
    );

    return NextResponse.json({
      fileKey,
      viewUrl,
      fileName: file.name,
      fileSize: file.size,
    });
  } catch (error: any) {
    console.error("Direct server upload error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to upload file to R2" },
      { status: 500 }
    );
  }
}
