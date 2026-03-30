import { NextResponse } from "next/server";

import { ensurePreviewServer } from "@/lib/preview";

export async function POST() {
  const preview = await ensurePreviewServer();

  return NextResponse.json({ preview });
}
