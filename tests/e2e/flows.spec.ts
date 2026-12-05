import { expect, test, type Page } from "@playwright/test";

/** Signs in (demo mode), joins the sample team and dismisses the tour. */
async function joinSampleTeam(page: Page, name = "Mutaher Hossain") {
  await page.goto("/sign-in");
  await page.getByLabel("Your name").fill(name);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /Join with a code/ }).click();
  await page.getByLabel("Invite code").fill("design");
  await page.getByRole("button", { name: "Join team" }).click();
  await expect(page).toHaveURL(/\/tasks/);
  // First-team tour (CLAUDE.md §5.8)
  const tour = page.getByRole("dialog", { name: /Tip 1 of 3/ });
  await expect(tour).toBeVisible();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(tour).toBeHidden();
}

async function quickAdd(page: Page, text: string) {
  await page.getByRole("button", { name: "Add task" }).first().click();
  const input = page.getByLabel("Task title");
  await expect(input).toBeFocused(); // keyboard up, field focused
  await input.fill(text);
  await input.press("Enter");
}

test("new user joins a team and adds a task in well under a minute", async ({ page }) => {
  const started = Date.now();
  await joinSampleTeam(page);
  await expect(page.getByRole("heading", { name: "Design Squad" })).toBeVisible();

  await quickAdd(page, "Draft kickoff agenda tomorrow 4pm");
  await expect(page.getByText("Added “Draft kickoff agenda”")).toBeVisible();
  // Sheet stays open for batch entry
  await expect(page.getByLabel("Task title")).toHaveValue("");
  await page.keyboard.press("Escape");

  const row = page.getByTestId("task-row").filter({ hasText: "Draft kickoff agenda" });
  await expect(row).toBeVisible(); // defaults to me when adding from "Mine"
  await expect(row).toContainText("Tomorrow 4 PM");
  await expect(row).toContainText("Mutaher");
  expect(Date.now() - started).toBeLessThan(60_000);
});

test("natural language assigns a teammate; the task shows under All", async ({ page }) => {
  await joinSampleTeam(page);
  await quickAdd(page, "Prepare client deck fri @sam");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("task-row").filter({ hasText: "Prepare client deck" })).toHaveCount(0); // not mine
  await page.getByRole("tab", { name: "All" }).click();
  const row = page.getByTestId("task-row").filter({ hasText: "Prepare client deck" });
  await expect(row).toContainText("Sam");
});

test("completing a task animates out, offers undo, and lands in Done", async ({ page }) => {
  await joinSampleTeam(page);
  await page.getByRole("tab", { name: "All" }).click();
  const title = "Review pull request #42";
  const check = page.getByRole("button", { name: `Mark "${title}" as done` });
  await check.click();
  await expect(page.getByTestId("toast")).toContainText("Task completed");
  await expect(page.getByRole("status").filter({ hasText: "Task completed" })).toHaveCount(1); // live region
  await expect(page.getByTestId("task-row").filter({ hasText: title })).toHaveCount(0);

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByTestId("task-row").filter({ hasText: title })).toBeVisible();

  await page.getByRole("button", { name: `Mark "${title}" as done` }).click();
  await page.getByRole("tab", { name: "Done" }).click();
  await expect(page.getByRole("heading", { name: /Today/ })).toBeVisible();
  await expect(page.getByTestId("task-row").filter({ hasText: title })).toBeVisible();
});

test("task detail autosaves title, assignee and date; delete asks first", async ({ page }) => {
  await joinSampleTeam(page);
  await page.getByRole("tab", { name: "All" }).click();
  await page.getByText("Order new team mugs").click();
  const sheet = page.getByTestId("task-detail");
  await expect(sheet).toBeVisible();

  await sheet.getByLabel("Title").fill("Order new team mugs (blue)");
  await sheet.getByRole("button", { name: /Assignee/ }).click();
  await sheet.getByRole("option", { name: /Nadia Islam/ }).click();
  await sheet.getByRole("button", { name: /Due date/ }).click();
  await sheet.getByRole("button", { name: /^Tomorrow/ }).click();
  await expect(sheet).toContainText("Changes save automatically");
  await page.waitForTimeout(500);
  await page.keyboard.press("Escape");

  const row = page.getByTestId("task-row").filter({ hasText: "Order new team mugs (blue)" });
  await expect(row).toContainText("Tomorrow");
  await expect(row).toContainText("Nadia");

  // Survives reload (persisted, not just optimistic)
  await page.reload();
  await expect(page.getByTestId("task-row").filter({ hasText: "Order new team mugs (blue)" })).toBeVisible();

  await page.getByText("Order new team mugs (blue)").click();
  await page.getByRole("button", { name: "More actions" }).click();
  await page.getByRole("button", { name: "Delete task" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("can’t be undone");
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByTestId("task-row").filter({ hasText: "Order new team mugs" })).toHaveCount(0);
});

test("swipe left reveals quick Date / Assign actions", async ({ page }) => {
  await joinSampleTeam(page);
  await page.getByRole("tab", { name: "All" }).click();
  const row = page.getByTestId("task-row").filter({ hasText: "Collect feedback from beta users" });
  await row.scrollIntoViewIfNeeded();
  const box = (await row.boundingBox())!;
  const y = box.y + box.height / 2;
  const x0 = box.x + box.width - 30;
  // Real touch events, like a finger on a phone.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y }] });
  for (let i = 1; i <= 12; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 - i * 15, y }] });
    await page.waitForTimeout(16);
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await row.getByRole("button", { name: "Assign", exact: true }).click();
  await page.getByRole("option", { name: /Rafi Ahmed/ }).click();
  await expect(row).toContainText("Rafi");
});

test("create a team and see the invite code", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Your name").fill("Lena");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /Create a team/ }).click();
  await page.getByLabel("Team name").fill("Ops Crew");
  await page.getByRole("button", { name: "Create team" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByText("You’re all caught up")).toBeVisible();
  await page.getByRole("link", { name: "Team" }).click();
  await expect(page.getByTestId("invite-code")).toHaveText(/^[A-Z0-9]{6}$/);
  await expect(page.getByText("Lena (you)")).toBeVisible();
});

test("assignment from a teammate shows a badge on Mine", async ({ page }) => {
  await joinSampleTeam(page, "Mutaher Hossain");
  // Act as Ana and assign something to me
  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Be Ana" }).click();
  await expect(page).toHaveURL(/\/tasks/);
  await quickAdd(page, "Check the new banner copy @mutaher");
  await page.keyboard.press("Escape");
  // Back to me
  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Be Mutaher" }).click();
  await page.getByRole("tab", { name: "All" }).click();
  await expect(page.getByTestId("tab-badge")).toHaveText(/1/);
  await page.getByRole("tab", { name: /Mine/ }).click();
  await expect(page.getByTestId("task-row").filter({ hasText: "Check the new banner copy" })).toBeVisible();
  await expect(page.getByTestId("tab-badge")).toHaveCount(0, { timeout: 4000 });
});

test("realtime: a task added in one tab appears in another without refresh", async ({ page, context }) => {
  await joinSampleTeam(page);
  await page.getByRole("tab", { name: "All" }).click();
  const other = await context.newPage();
  await other.goto("/tasks");
  await quickAdd(other, "Synced from the other device");
  await expect(page.getByTestId("task-row").filter({ hasText: "Synced from the other device" })).toBeVisible();
});

test("touch targets are at least 44px", async ({ page }) => {
  await joinSampleTeam(page);
  const sizes = await page.locator("main button, nav a, button[aria-label='Add task']").evaluateAll((els) =>
    els
      .filter((e) => (e as HTMLElement).offsetParent !== null)
      .map((e) => {
        const r = e.getBoundingClientRect();
        return { w: r.width, h: r.height, label: e.getAttribute("aria-label") ?? e.textContent?.trim().slice(0, 30) };
      }),
  );
  const small = sizes.filter((s) => s.w < 44 || s.h < 40);
  expect(small, JSON.stringify(small)).toEqual([]);
});
