import { NextRequest, NextResponse } from "next/server";

import { createConsultRequest, inferProjectIntentFromGoal } from "@/lib/consult";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      userGoal?: string;
      projectName?: string;
      filesCount?: number;
      buildStatus?: "idle" | "passing" | "warning" | "failing";
      repairAttempts?: number;
      hasAuth?: boolean;
      hasBilling?: boolean;
      hasExternalIntegrations?: boolean;
      hasMigrations?: boolean;
      previewStatus?: "idle" | "starting" | "running" | "error";
      previewLogs?: string[];
      riskAssessment?: {
        riskScore: number;
        riskReasons: string[];
        repairAttempts: number;
        buildStatus: "idle" | "passing" | "warning" | "failing";
        projectIntent: "prototype" | "internal" | "production" | "client";
        consultRecommendation:
          | "AI can proceed"
          | "AI can proceed with warnings"
          | "Human developer recommended"
          | "Human developer required for safe launch";
        productionReadiness: "low" | "medium" | "high";
        developerRescueEligible: boolean;
      };
    };

    if (!body.userGoal || !body.projectName || !body.filesCount || !body.riskAssessment) {
      return NextResponse.json(
        { error: "Missing required project context for developer rescue." },
        { status: 400 },
      );
    }

    const consultRequest = createConsultRequest({
      projectIntent: inferProjectIntentFromGoal(body.userGoal),
      userGoal: body.userGoal,
      projectName: body.projectName,
      filesCount: body.filesCount,
      buildStatus: body.buildStatus ?? "warning",
      repairAttempts: body.repairAttempts ?? 0,
      hasAuth: body.hasAuth ?? false,
      hasBilling: body.hasBilling ?? false,
      hasExternalIntegrations: body.hasExternalIntegrations ?? false,
      hasMigrations: body.hasMigrations ?? false,
      previewStatus: body.previewStatus ?? "idle",
      previewLogs: body.previewLogs ?? [],
      riskAssessment: body.riskAssessment,
    });

    return NextResponse.json({ consultRequest });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to create developer rescue request.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
