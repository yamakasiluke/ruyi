import { NextRequest, NextResponse } from "next/server";

import { getConsultRequest } from "@/lib/consult";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const consultRequest = getConsultRequest(id);

  if (!consultRequest) {
    return NextResponse.json({ error: "Consult request not found." }, { status: 404 });
  }

  return NextResponse.json({ consultRequest });
}
