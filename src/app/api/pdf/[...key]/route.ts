import { NextRequest, NextResponse } from "next/server";
import { getFileBuffer } from "@/lib/r2";
import { requireAuth } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ key: string[] }> }
) {
  const auth = await requireAuth();
  if (auth.response) return auth.response;

  try {
    const { key } = await params;
    const fullKey = key.join("/");

    const buffer = await getFileBuffer(fullKey);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${key[key.length - 1]}"`,
      },
    });
  } catch (error: any) {
    console.error("PDF stream error:", error);
    return new NextResponse("PDF not found in storage", { status: 404 });
  }
}
