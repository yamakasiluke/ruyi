import { expect, test } from "@playwright/test";

test("@smoke homepage loads", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /realistic production rescue/i })).toBeVisible();
});

test("@smoke editor loads", async ({ page }) => {
  await page.goto("/editor");
  await expect(page.getByTestId("workspace-file-list")).toBeVisible();
  await expect(page.getByTestId("editor-surface")).toBeVisible();
});

test("@smoke control plane routes load", async ({ page }) => {
  const routes = [
    { path: "/dashboard", heading: "Dashboard" },
    { path: "/spec", heading: "Spec" },
    { path: "/plan", heading: "Plan" },
    { path: "/runs", heading: "Runs" },
    { path: "/rescue", heading: "Rescue" },
  ];

  for (const route of routes) {
    await page.goto(route.path);
    await expect(page.locator("h1", { hasText: route.heading })).toBeVisible();
  }
});

test("@smoke workspace metadata returns files and preview state", async ({ request }) => {
  const response = await request.get("/api/ide/workspace");
  expect(response.ok()).toBeTruthy();

  const payload = await response.json();
  expect(Array.isArray(payload.files)).toBe(true);
  expect(payload.files.length).toBeGreaterThan(0);
  expect(payload.preview).toBeTruthy();
  expect(typeof payload.preview.status).toBe("string");
  expect(payload.riskAssessment).toBeTruthy();
  expect(typeof payload.riskAssessment.consultRecommendation).toBe("string");
});

test("@smoke preview start returns valid state", async ({ request }) => {
  const response = await request.post("/api/ide/preview/start");
  expect(response.ok()).toBeTruthy();

  const payload = await response.json();
  expect(payload.preview).toBeTruthy();
  expect(["starting", "running"]).toContain(payload.preview.status);
});

test("@smoke consult request API validates and returns rescue payload", async ({ request }) => {
  const response = await request.post("/api/consult/request", {
    data: {
      userGoal: "Launch this production app safely",
      projectName: "AI App Builder Starter",
      filesCount: 12,
      buildStatus: "warning",
      repairAttempts: 2,
      hasAuth: false,
      hasBilling: false,
      hasExternalIntegrations: true,
      hasMigrations: true,
      previewStatus: "running",
      previewLogs: [],
      riskAssessment: {
        riskScore: 56,
        riskReasons: ["External integrations increase edge cases and failure modes."],
        repairAttempts: 2,
        buildStatus: "warning",
        projectIntent: "production",
        consultRecommendation: "Human developer recommended",
        productionReadiness: "medium",
        developerRescueEligible: true,
      },
    },
  });

  expect(response.ok()).toBeTruthy();
  const payload = await response.json();
  expect(payload.consultRequest).toBeTruthy();
  expect(payload.consultRequest.recommendedOutcome).toBe("code rescue + implementation plan");
});
