type BuildStatus = "idle" | "passing" | "warning" | "failing";
type ProjectIntent = "prototype" | "internal" | "production" | "client";
type ConsultRecommendation =
  | "AI can proceed"
  | "AI can proceed with warnings"
  | "Human developer recommended"
  | "Human developer required for safe launch";

export type ProjectRiskAssessment = {
  riskScore: number;
  riskReasons: string[];
  repairAttempts: number;
  buildStatus: BuildStatus;
  projectIntent: ProjectIntent;
  consultRecommendation: ConsultRecommendation;
  productionReadiness: "low" | "medium" | "high";
  developerRescueEligible: boolean;
};

export type ConsultRequestInput = {
  projectIntent: ProjectIntent;
  userGoal: string;
  projectName: string;
  filesCount: number;
  buildStatus: BuildStatus;
  repairAttempts: number;
  hasAuth: boolean;
  hasBilling: boolean;
  hasExternalIntegrations: boolean;
  hasMigrations: boolean;
  previewStatus: "idle" | "starting" | "running" | "error";
  previewLogs: string[];
  riskAssessment: ProjectRiskAssessment;
};

export type ConsultRequest = {
  id: string;
  createdAt: string;
  projectIntent: ProjectIntent;
  userGoal: string;
  riskScore: number;
  riskReasons: string[];
  repairAttempts: number;
  buildStatus: BuildStatus;
  consultRecommendation: ConsultRecommendation;
  recommendedOutcome: "code rescue + implementation plan";
  repoSnapshot: {
    filesCount: number;
    previewStatus: string;
  };
  devRecommendation: {
    severity: "moderate" | "high" | "critical";
    recommendedNextSteps: string[];
    estimatedFixScope: "small" | "medium" | "large";
    liveDeveloperRecommended: boolean;
  };
  status: "submitted";
};

const consultStore = new Map<string, ConsultRequest>();

export function assessProjectRisk(input: {
  projectIntent: ProjectIntent;
  buildStatus: BuildStatus;
  repairAttempts: number;
  hasAuth: boolean;
  hasBilling: boolean;
  hasExternalIntegrations: boolean;
  hasMigrations: boolean;
  previewStatus: "idle" | "starting" | "running" | "error";
  userRequestedHelp?: boolean;
}) {
  let riskScore = 8;
  const riskReasons: string[] = [];

  if (input.buildStatus === "failing") {
    riskScore += 28;
    riskReasons.push("Build or verification is failing.");
  } else if (input.buildStatus === "warning") {
    riskScore += 12;
    riskReasons.push("Verification warnings suggest production risk.");
  }

  if (input.repairAttempts >= 3) {
    riskScore += 24;
    riskReasons.push("Repeated repair loops indicate the AI may be stuck.");
  } else if (input.repairAttempts >= 1) {
    riskScore += 8;
    riskReasons.push("At least one repair attempt has already been needed.");
  }

  if (input.hasAuth) {
    riskScore += 12;
    riskReasons.push("Authentication flows usually need production review.");
  }

  if (input.hasBilling) {
    riskScore += 18;
    riskReasons.push("Billing and payment logic raise operational risk.");
  }

  if (input.hasExternalIntegrations) {
    riskScore += 12;
    riskReasons.push("External integrations increase edge cases and failure modes.");
  }

  if (input.hasMigrations) {
    riskScore += 10;
    riskReasons.push("Schema or data migration work needs production caution.");
  }

  if (input.previewStatus === "error") {
    riskScore += 10;
    riskReasons.push("Preview instability suggests the generated app is not yet realistic.");
  }

  if (input.projectIntent === "production" || input.projectIntent === "client") {
    riskScore += 16;
    riskReasons.push("The project is intended for a real launch or client delivery.");
  }

  if (input.userRequestedHelp) {
    riskScore += 8;
    riskReasons.push("The user explicitly requested human assistance.");
  }

  riskScore = Math.min(riskScore, 100);

  let consultRecommendation: ConsultRecommendation = "AI can proceed";
  let productionReadiness: "low" | "medium" | "high" = "high";

  if (riskScore >= 70) {
    consultRecommendation = "Human developer required for safe launch";
    productionReadiness = "low";
  } else if (riskScore >= 45) {
    consultRecommendation = "Human developer recommended";
    productionReadiness = "medium";
  } else if (riskScore >= 25) {
    consultRecommendation = "AI can proceed with warnings";
    productionReadiness = "medium";
  }

  return {
    riskScore,
    riskReasons,
    repairAttempts: input.repairAttempts,
    buildStatus: input.buildStatus,
    projectIntent: input.projectIntent,
    consultRecommendation,
    productionReadiness,
    developerRescueEligible:
      consultRecommendation === "Human developer recommended" ||
      consultRecommendation === "Human developer required for safe launch",
  } satisfies ProjectRiskAssessment;
}

export function createConsultRequest(input: ConsultRequestInput) {
  const severity =
    input.riskAssessment.riskScore >= 70
      ? "critical"
      : input.riskAssessment.riskScore >= 45
        ? "high"
        : "moderate";

  const estimatedFixScope =
    input.riskAssessment.riskScore >= 70
      ? "large"
      : input.riskAssessment.riskScore >= 45
        ? "medium"
        : "small";

  const request: ConsultRequest = {
    id: `consult_${Date.now()}`,
    createdAt: new Date().toISOString(),
    projectIntent: input.projectIntent,
    userGoal: input.userGoal,
    riskScore: input.riskAssessment.riskScore,
    riskReasons: input.riskAssessment.riskReasons,
    repairAttempts: input.repairAttempts,
    buildStatus: input.buildStatus,
    consultRecommendation: input.riskAssessment.consultRecommendation,
    recommendedOutcome: "code rescue + implementation plan",
    repoSnapshot: {
      filesCount: input.filesCount,
      previewStatus: input.previewStatus,
    },
    devRecommendation: {
      severity,
      recommendedNextSteps: [
        "Review the repo and current control-plane artifacts.",
        "Reproduce the failing or risky workflow with the provided preview/build context.",
        "Return a concrete rescue report with fixes, gaps, and launch blockers.",
      ],
      estimatedFixScope,
      liveDeveloperRecommended: input.riskAssessment.developerRescueEligible,
    },
    status: "submitted",
  };

  consultStore.set(request.id, request);
  return request;
}

export function getConsultRequest(id: string) {
  return consultStore.get(id) ?? null;
}

export function inferProjectIntentFromGoal(goal: string): ProjectIntent {
  const normalized = goal.toLowerCase();
  if (normalized.includes("client")) return "client";
  if (normalized.includes("launch") || normalized.includes("production")) return "production";
  if (normalized.includes("internal")) return "internal";
  return "prototype";
}
