import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function signInAndJoin(page: Page) {
  await page.goto("/sign-in");
  await page.getByLabel("Your name").fill("Axe Tester");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /Join with a code/ }).click();
  await page.getByLabel("Invite code").fill("DESIGN");
  await page.getByRole("button", { name: "Join team" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
}

async function audit(page: Page, label: string) {
  await page.waitForTimeout(400); // let enter animations settle
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${label}: ${v.id} — ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

for (const theme of ["light", "dark"] as const) {
  test(`WCAG 2.1 AA on main screens (${theme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await signInAndJoin(page);
    await page.getByRole("tab", { name: "All" }).click();
    await audit(page, "tasks/all");
    await page.getByRole("tab", { name: "Done" }).click();
    await audit(page, "tasks/done");
    await page.getByRole("button", { name: "Add task" }).first().click();
    await page.getByLabel("Task title").fill("Check contrast tomorrow");
    await audit(page, "quick-add");
    await page.keyboard.press("Escape");
    await page.getByRole("tab", { name: "All" }).click();
    await page.getByText("Finalize onboarding copy").click();
    await audit(page, "detail");
    await page.keyboard.press("Escape");
    await page.getByRole("link", { name: "Team" }).click();
    await audit(page, "team");
    await page.getByRole("link", { name: "Settings" }).click();
    await audit(page, "settings");
    for (const path of ["/privacy", "/terms", "/support", "/about"]) {
      await page.goto(path);
      await audit(page, path);
    }
  });
}
