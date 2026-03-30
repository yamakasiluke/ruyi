import { NextResponse } from "next/server";

import { getPreviewState } from "@/lib/preview";

export async function GET() {
  const preview = await getPreviewState();

  return NextResponse.json({ preview });
}
