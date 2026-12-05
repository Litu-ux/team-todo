import { expect, test } from "@playwright/test";

test("installable PWA: manifest + offline shell with cached tasks", async ({ page, context }) => {
  const manifest = await (await page.request.get("/manifest.json")).json();
  expect(manifest.display).toBe("standalone");
  expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));

  await page.goto("/sign-in");
  await page.getByLabel("Your name").fill("Offline Olivia");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /Join with a code/ }).click();
  await page.getByLabel("Invite code").fill("DESIGN");
  await page.getByRole("button", { name: "Join team" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // let the service worker control the page and warm caches
  await page.getByRole("tab", { name: "All" }).click();
  await expect(page.getByText("Finalize onboarding copy")).toBeVisible();
  await page.waitForTimeout(1500);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText("Finalize onboarding copy")).toBeVisible();

  // Writes still work offline (demo backend is on-device; Supabase mode queues and retries)
  await page.getByRole("button", { name: 'Mark "Finalize onboarding copy" as done' }).click();
  await expect(page.getByTestId("toast")).toContainText("Task completed");
  await context.setOffline(false);
});
