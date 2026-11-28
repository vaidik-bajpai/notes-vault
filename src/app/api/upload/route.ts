import { NextRequest, NextResponse } from "next/server";
import { uploadBufferToR2 } from "@/lib/r2";
import { requireAuth } from "@/lib/auth";
import { MAX_PDF_BYTES, toUserFriendlyApiMessage } from "@/lib/errors";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const auth = await requireAuth("admin");
  if (auth.response) return auth.response;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch (err) {
    console.error("Upload formData parse error:", err);
    return NextResponse.json(
      { error: "We couldn't read the uploaded file. Please try again with a PDF under 50 MB." },
      { status: 400 }
    );
  }

  try {
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "Please choose a PDF file to upload." },
        { status: 400 }
      );
    }

    const isPdf =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      return NextResponse.json(
        { error: "Only PDF files are supported." },
        { status: 400 }
      );
    }

    if (file.size > MAX_PDF_BYTES) {
      return NextResponse.json(
        { error: "This PDF is larger than 50 MB. Please upload a smaller file." },
        { status: 413 }
      );
    }

    const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const fileKey = `slides/${Date.now()}-${cleanName}`;
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    await uploadBufferToR2(fileKey, buffer, file.type || "application/pdf");
    const viewUrl = `/api/pdf/${fileKey}`;

    return NextResponse.json({
      fileKey,
      viewUrl,
      fileName: file.name,
      fileSize: file.size,
    });
  } catch (error: unknown) {
    console.error("Direct server upload error:", error);
    return NextResponse.json(
      {
        error: toUserFriendlyApiMessage(
          error,
          "We couldn't upload your file right now. Please try again in a moment."
        ),
      },
      { status: 500 }
    );
  }
}
