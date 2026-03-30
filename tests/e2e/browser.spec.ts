import { expect, test } from "@playwright/test";

test("@browser editor shows code surface and controls", async ({ page }) => {
  await page.goto("/editor");

  await expect(page.getByTestId("workspace-file-list")).toBeVisible();
  await expect(page.getByTestId("editor-surface")).toBeVisible();
  await expect(page.getByTestId("save-file-button")).toBeVisible();
  await expect(page.getByTestId("preview-status")).toBeVisible();
  await expect(page.getByTestId("consult-cta")).toBeVisible();
});

test("@browser selecting a file updates active tab", async ({ page }) => {
  await page.goto("/editor");

  await page.getByTestId("workspace-file-app-page-tsx").click();
  await expect(page.getByTestId("editor-active-file")).toContainText("app/page.tsx");
});

test("@browser rescue handoff opens and shows production readiness", async ({ page }) => {
  await page.goto("/editor");

  await page.getByTestId("consult-cta").click();
  await expect(page.getByTestId("consult-handoff")).toBeVisible();
  await expect(page.getByTestId("risk-reasons")).toBeVisible();
});

test("@browser dashboard and spec routes show control plane shell", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("link", { name: "Spec" })).toBeVisible();
  await expect(page.getByText(/next action/i)).toBeVisible();

  await page.goto("/spec");
  await expect(page.getByRole("button", { name: /save spec settings/i })).toBeVisible();
});
