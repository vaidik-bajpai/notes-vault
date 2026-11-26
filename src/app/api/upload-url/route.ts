import { NextRequest, NextResponse } from "next/server";
import { getPresignedUploadUrl, getFileViewUrl } from "@/lib/r2";

export async function POST(req: NextRequest) {
  try {
    const { fileName, fileType } = await req.json();

    if (!fileName) {
      return NextResponse.json({ error: "fileName is required" }, { status: 400 });
    }

    const cleanName = fileName.replace(/[^a-zA-Z0-9.-]/g, "_");
    const fileKey = `slides/${Date.now()}-${cleanName}`;
    const contentType = fileType || "application/pdf";

    const { uploadUrl } = await getPresignedUploadUrl(fileKey, contentType);
    const viewUrl = await getFileViewUrl(fileKey);

    return NextResponse.json({
      uploadUrl,
      fileKey,
      viewUrl,
    });
  } catch (error: any) {
    console.error("Error generating presigned upload URL:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to generate upload URL" },
      { status: 500 }
    );
  }
}
