import { NextRequest, NextResponse } from "next/server";
import { getFileViewUrl } from "@/lib/r2";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const key = searchParams.get("key");

    if (!key) {
      return NextResponse.json({ error: "key is required" }, { status: 400 });
    }

    const url = await getFileViewUrl(key);
    return NextResponse.json({ url });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to get file URL" },
      { status: 500 }
    );
  }
}
