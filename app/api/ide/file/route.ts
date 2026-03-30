import { NextRequest, NextResponse } from "next/server";

import { readWorkspaceFile, writeWorkspaceFile } from "@/lib/ide";

export async function GET(request: NextRequest) {
  const relativePath = request.nextUrl.searchParams.get("path");

  if (!relativePath) {
    return NextResponse.json({ error: "Missing path query parameter." }, { status: 400 });
  }

  try {
    const content = await readWorkspaceFile(relativePath);
    return NextResponse.json({ path: relativePath, content });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to read file.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      path?: string;
      content?: string;
    };

    if (!body.path || typeof body.content !== "string") {
      return NextResponse.json(
        { error: "Request body must include path and content." },
        { status: 400 },
      );
    }

    await writeWorkspaceFile(body.path, body.content);

    return NextResponse.json({ ok: true, path: body.path });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to write file.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
