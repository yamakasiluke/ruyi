import { NextResponse } from "next/server";

import { listWorkspaceFiles } from "@/lib/ide";

export async function GET() {
  const files = await listWorkspaceFiles();

  return NextResponse.json({ files });
}
