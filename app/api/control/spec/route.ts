import { NextRequest, NextResponse } from "next/server";

import { updateSpecFields } from "@/lib/control-plane";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string;
      description?: string;
      humanRescueEnabled?: boolean;
      humanRescueTriggerMode?: string;
    };

    const spec = await updateSpecFields(body);
    return NextResponse.json({ spec });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update spec.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
