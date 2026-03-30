import { expect, test } from "@playwright/test";

test("@e2e save flow and preview controls work", async ({ page, request }) => {
  const original = await request.get("/api/ide/file?path=README.md");
  const originalPayload = await original.json();
  const originalContent = String(originalPayload.content);
  const updatedContent = `${originalContent}\n<!-- e2e marker -->`;

  await page.goto("/editor");
  await page.getByTestId("workspace-file-README-md").click();
  await expect(page.getByTestId("editor-active-file")).toContainText("README.md");

  await page.evaluate((value) => {
    const ide = (window as typeof window & {
      __RUIY_IDE_TEST__?: { setDraft: (filePath: string, nextContent: string) => void };
    }).__RUIY_IDE_TEST__;

    ide?.setDraft("README.md", value);
  }, updatedContent);

  await expect(page.getByTestId("save-file-button")).toBeEnabled();
  await page.getByTestId("save-file-button").click();
  await expect(page.getByTestId("save-state")).toContainText(/buffer matches disk/i);

  const saved = await request.get("/api/ide/file?path=README.md");
  const savedPayload = await saved.json();
  expect(String(savedPayload.content)).toContain("<!-- e2e marker -->");

  await page.getByTestId("restart-preview-button").click();
  await expect(page.getByTestId("preview-status")).toContainText(/preview/i);

  await request.put("/api/ide/file", {
    data: {
      path: "README.md",
      content: originalContent,
    },
  });
});

test("@e2e consult request can be submitted from the IDE", async ({ page }) => {
  await page.goto("/editor");

  await page.getByTestId("consult-cta").click();
  await page.getByTestId("submit-consult-request").click();
  await expect(page.getByTestId("consult-status")).toContainText(/submitted/i);
});

test("@e2e plan and rescue notes can be updated", async ({ page, request }) => {
  await page.goto("/plan");
  await page.getByRole("button", { name: "completed" }).first().click();

  await request.post("/api/control/rescue", {
    data: {
      notes: "Rescue workflow reviewed from the control plane.",
      lastConsultRequestId: null,
    },
  });

  await page.goto("/rescue");
  const notes = page.locator("textarea").first();
  await expect(notes).toHaveValue("Rescue workflow reviewed from the control plane.");
});
