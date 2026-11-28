import { NextRequest, NextResponse } from "next/server";
import { getPresignedUploadUrl } from "@/lib/r2";
import { requireAuth } from "@/lib/auth";
import { toUserFriendlyApiMessage } from "@/lib/errors";

export async function POST(req: NextRequest) {
  const auth = await requireAuth("admin");
  if (auth.response) return auth.response;

  try {
    const { fileName, fileType } = await req.json();

    if (!fileName) {
      return NextResponse.json(
        { error: "Please choose a file to upload." },
        { status: 400 }
      );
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
    console.error("Error generating presigned upload URL:", error);
    return NextResponse.json(
      {
        error: toUserFriendlyApiMessage(
          error,
          "We couldn't start the upload right now. Please try again."
        ),
      },
      { status: 500 }
    );
  }
}
