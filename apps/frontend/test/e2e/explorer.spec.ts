import { test, expect } from "@playwright/test";

test("expand node and show right panel children", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByText("Folder Browser")).toBeVisible();

  // Assumes seeded data is available and backend is running.
  const firstToggle = page.locator(".tree-toggle").first();
  await firstToggle.click();

  const firstFolderLabel = page.locator(".tree-label").first();
  await firstFolderLabel.click();

  await expect(page.getByRole("heading", { name: "Contents" })).toBeVisible();
});

