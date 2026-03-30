import { NextResponse } from "next/server";

import { restartPreviewServer } from "@/lib/preview";

export async function POST() {
  const preview = await restartPreviewServer();

  return NextResponse.json({ preview });
}
