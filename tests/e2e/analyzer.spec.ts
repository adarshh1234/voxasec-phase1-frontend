import { expect, test } from "@playwright/test";

test("paste sample -> analyze -> open finding -> view diff", async ({ page }) => {
  await page.goto("/console/analyzer");

  // Load sample AI-generated code
  await page.getByRole("button", { name: /Load sample AI-generated code/i }).click();

  // Run analysis
  await page.getByRole("button", { name: /Analyze Code/i }).click();

  // Wait for results view to render
  await expect(page.getByText(/Findings \(/i)).toBeVisible({ timeout: 15_000 });

  // Open first finding
  await page
    .getByText(/SQL Injection via Unsanitized Query Interpolation/i)
    .first()
    .click();

  // Verify finding drawer & diff section
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByText(/Suggested Fix \(Diff\)/i)).toBeVisible();
});
