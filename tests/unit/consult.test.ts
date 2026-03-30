import { assessProjectRisk, createConsultRequest } from "@/lib/consult";

describe("lib/consult", () => {
  it("does not escalate a low-risk internal tool", () => {
    const assessment = assessProjectRisk({
      projectIntent: "internal",
      buildStatus: "passing",
      repairAttempts: 0,
      hasAuth: false,
      hasBilling: false,
      hasExternalIntegrations: false,
      hasMigrations: false,
      previewStatus: "running",
    });

    expect(assessment.consultRecommendation).toBe("AI can proceed");
    expect(assessment.developerRescueEligible).toBe(false);
  });

  it("recommends a human developer for repeated failing repair loops", () => {
    const assessment = assessProjectRisk({
      projectIntent: "production",
      buildStatus: "failing",
      repairAttempts: 3,
      hasAuth: true,
      hasBilling: false,
      hasExternalIntegrations: true,
      hasMigrations: true,
      previewStatus: "error",
    });

    expect(assessment.consultRecommendation).toBe(
      "Human developer required for safe launch",
    );
    expect(assessment.riskReasons.length).toBeGreaterThan(0);
  });

  it("creates a developer rescue payload with repo context", () => {
    const assessment = assessProjectRisk({
      projectIntent: "production",
      buildStatus: "warning",
      repairAttempts: 2,
      hasAuth: true,
      hasBilling: true,
      hasExternalIntegrations: false,
      hasMigrations: false,
      previewStatus: "running",
    });

    const request = createConsultRequest({
      projectIntent: "production",
      userGoal: "Launch a production app safely",
      projectName: "AI App Builder Starter",
      filesCount: 12,
      buildStatus: "warning",
      repairAttempts: 2,
      hasAuth: true,
      hasBilling: true,
      hasExternalIntegrations: false,
      hasMigrations: false,
      previewStatus: "running",
      previewLogs: [],
      riskAssessment: assessment,
    });

    expect(request.recommendedOutcome).toBe("code rescue + implementation plan");
    expect(request.repoSnapshot.filesCount).toBe(12);
    expect(request.devRecommendation.recommendedNextSteps.length).toBeGreaterThan(0);
  });
});
