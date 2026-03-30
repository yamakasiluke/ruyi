import { NextResponse } from "next/server";

import { buildDashboardSummary } from "@/lib/control-plane";

export async function GET() {
  const summary = await buildDashboardSummary();
  return NextResponse.json(summary);
}
