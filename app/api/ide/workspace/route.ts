import { NextResponse } from "next/server";

import { assessProjectRisk } from "@/lib/consult";
import { listWorkspaceFiles } from "@/lib/ide";
import { getPreviewState } from "@/lib/preview";

export async function GET() {
  const [files, preview] = await Promise.all([listWorkspaceFiles(), getPreviewState()]);
  const hasAuth = files.some((file) => file.path.includes("auth"));
  const hasBilling = files.some((file) => file.path.includes("billing") || file.path.includes("payment"));
  const hasExternalIntegrations = files.some(
    (file) =>
      file.path.includes("supabase") ||
      file.path.includes("stripe") ||
      file.path.includes("integration"),
  );
  const hasMigrations = files.some(
    (file) => file.path.includes("prisma") || file.path.includes("migration"),
  );
  const riskAssessment = assessProjectRisk({
    projectIntent: "production",
    buildStatus: preview.status === "error" ? "failing" : "passing",
    repairAttempts: preview.lastError ? 2 : 0,
    hasAuth,
    hasBilling,
    hasExternalIntegrations,
    hasMigrations,
    previewStatus: preview.status,
  });

  return NextResponse.json({
    files,
    preview,
    riskAssessment,
    editor: {
      saveMode: "manual",
      roots: ["app", "components", "docs", "lib", "prisma", "prompts"],
    },
  });
}
