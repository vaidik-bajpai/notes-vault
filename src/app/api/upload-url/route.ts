import { NextRequest, NextResponse } from "next/server";
import { getPresignedUploadUrl } from "@/lib/r2";
import { requireAuth } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const auth = await requireAuth("admin");
  if (auth.response) return auth.response;

  try {
    const { fileName, fileType } = await req.json();

    if (!fileName) {
      return NextResponse.json({ error: "fileName is required" }, { status: 400 });
    }

    const cleanName = fileName.replace(/[^a-zA-Z0-9.-]/g, "_");
    const fileKey = `slides/${Date.now()}-${cleanName}`;
    const contentType = fileType || "application/pdf";

    const { uploadUrl } = await getPresignedUploadUrl(fileKey, contentType);
    const viewUrl = `/api/pdf/${fileKey}`;

    return NextResponse.json({
      uploadUrl,
      fileKey,
      viewUrl,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to generate upload URL";
    console.error("Error generating presigned upload URL:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
