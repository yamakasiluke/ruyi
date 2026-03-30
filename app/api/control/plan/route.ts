import { NextRequest, NextResponse } from "next/server";

import { updatePlanItem } from "@/lib/control-plane";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      type?: string;
      status?: "pending" | "in_progress" | "completed";
      notes?: string;
    };

    if (!body.type) {
      return NextResponse.json({ error: "Plan item type is required." }, { status: 400 });
    }

    const plan = await updatePlanItem({
      type: body.type,
      status: body.status,
      notes: body.notes,
    });

    return NextResponse.json({ plan });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update plan.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
