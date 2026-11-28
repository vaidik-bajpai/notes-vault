import { NextRequest, NextResponse } from "next/server";
import { getFileViewUrl } from "@/lib/r2";
import { requireAuth } from "@/lib/auth";
import { toUserFriendlyApiMessage } from "@/lib/errors";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.response) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const key = searchParams.get("key");

    if (!key) {
      return NextResponse.json({ error: "Please specify a file." }, { status: 400 });
    }

    const url = await getFileViewUrl(key);
    return NextResponse.json({ url });
  } catch (error: unknown) {
    console.error("File URL error:", error);
    return NextResponse.json(
      {
        error: toUserFriendlyApiMessage(
          error,
          "We couldn't open this file right now. Please try again."
        ),
      },
      { status: 500 }
    );
  }
}
