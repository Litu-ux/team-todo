import { expect, test } from "@playwright/test";

test("legal and support pages are reachable before signing in", async ({ page }) => {
  await page.goto("/sign-in");
  for (const [link, heading] of [
    ["Privacy", "Privacy Policy"],
    ["Terms", "Terms of Use"],
    ["Support", "Help & Support"],
    ["About", "About"],
  ] as const) {
    await page.getByRole("navigation", { name: "Legal" }).getByRole("link", { name: link, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page).toHaveURL(/sign-in/);
  }
});

test("support page explains account deletion", async ({ page }) => {
  await page.goto("/support");
  await expect(page.getByRole("heading", { name: "Delete your account and data" })).toBeVisible();
  await page.getByText("How do I invite teammates?").click();
  await expect(page.getByText(/Open the Team tab and tap Invite/)).toBeVisible();
});

test("a user can delete their account from Settings", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Your name").fill("Temporary Tom");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /Join with a code/ }).click();
  await page.getByLabel("Invite code").fill("DESIGN");
  await page.getByRole("button", { name: "Join team" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Delete account" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("can’t be undone");
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete account" }).click();
  await expect(page).toHaveURL(/sign-in/);
  // The account is gone: the team no longer lists Tom
  await page.getByLabel("Your name").fill("Ana Costa");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("link", { name: "Team" }).click();
  await expect(page.getByText("Ana Costa (you)")).toBeVisible();
  await expect(page.getByText("Temporary Tom")).toHaveCount(0);
});
