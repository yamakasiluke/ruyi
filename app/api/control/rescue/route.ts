import { NextRequest, NextResponse } from "next/server";

import { updateRescueNotes } from "@/lib/control-plane";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      notes?: string;
      lastConsultRequestId?: string | null;
    };

    if (typeof body.notes !== "string") {
      return NextResponse.json({ error: "Rescue notes are required." }, { status: 400 });
    }

    const controlState = await updateRescueNotes({
      notes: body.notes,
      lastConsultRequestId: body.lastConsultRequestId,
    });

    return NextResponse.json({ controlState });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update rescue notes.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
