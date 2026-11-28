import { NextResponse } from "next/server";

export async function DELETE() {
  return NextResponse.json(
    { error: "Deleting generated quizzes is disabled." },
    { status: 403 }
  );
}
