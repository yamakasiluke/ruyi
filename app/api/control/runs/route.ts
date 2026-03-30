import { NextResponse } from "next/server";

import { readControlState } from "@/lib/control-plane";

export async function GET() {
  const controlState = await readControlState();
  return NextResponse.json(controlState);
}
