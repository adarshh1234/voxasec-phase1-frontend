import { expect, test } from "@playwright/test";

test("full-stack E2E (USE_MOCKS=false): signup -> analyzer -> suppress -> export -> logout -> auth guard", async ({
  page,
}) => {
  const uniqueEmail = `e2e_${Date.now()}@voxasec.dev`;

  // 1. Unauthenticated /console redirects to /login
  await page.goto("/console/analyzer");
  await expect(page).toHaveURL(/\/login/, { timeout: 15_000 });

  // 2. Signup
  await page.goto("/signup");
  await page.getByLabel("Full Name").fill("E2E Operator");
  await page.getByLabel("Organization").fill(`E2E Org ${Date.now()}`);
  await page.getByLabel("Work Email").fill(uniqueEmail);
  await page.getByLabel("Password").fill("Password123!");
  await page.getByRole("button", { name: /Create Workspace/i }).click();

  await expect(page).toHaveURL(/\/console\/analyzer/, { timeout: 15_000 });

  // 3. Paste code with known issues (SQLi + missing await) and analyze
  await page.getByRole("button", { name: /Load sample AI-generated code/i }).click();
  await page.getByRole("button", { name: /Analyze Code/i }).click();

  // 4. Wait for completed results
  await expect(page.getByText(/Findings \(/i)).toBeVisible({ timeout: 25_000 });

  // 5. Open finding & mark false positive with reason
  await page
    .getByText(/SQL Injection via Unsanitized Query Interpolation/i)
    .first()
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: /Mark false positive/i }).click();
  await page.getByPlaceholder(/Explain why this finding is suppressed/i).fill("E2E verified safe");
  await page.getByRole("button", { name: /Confirm & Log/i }).click();
  await expect(page.getByText(/Suppressed \(false positive\)/i)).toBeVisible({ timeout: 10_000 });

  await page.getByRole("button", { name: /Close finding drawer/i }).click();

  // 6. Export SARIF
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /^SARIF$/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toContain(".sarif.json");

  // 7. Logout and confirm /console redirects to /login
  await page.getByRole("button", { name: /E2E Operator/i }).click();
  await page.getByRole("button", { name: /Sign out/i }).click();
  await expect(page).toHaveURL(/\/login/, { timeout: 10_000 });

  await page.goto("/console/dashboard");
  await expect(page).toHaveURL(/\/login/, { timeout: 10_000 });
});
