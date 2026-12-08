const { test, expect } = require("@playwright/test");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.reload();
});

async function addTransaction(page, { description, amount, type = "expense", date }) {
  if (type === "income") await page.getByRole("button", { name: /income/i }).click();
  await page.locator("#description").fill(description);
  await page.locator("#amount").fill(String(amount));
  await page.locator("#date").fill(date);
  await page.getByRole("button", { name: /save transaction/i }).click();
}

test("creates, edits, filters and deletes transactions", async ({ page }) => {
  const today = new Date().toISOString().slice(0, 10);
  await addTransaction(page, { description: "Groceries", amount: 12500, date: today });
  await expect(page.locator("#expenseValue")).toContainText("12,500");
  await expect(page.getByText("Groceries")).toBeVisible();

  await page.getByRole("button", { name: /edit groceries/i }).click();
  await page.locator("#description").fill("Weekly groceries");
  await page.getByRole("button", { name: /update transaction/i }).click();
  await expect(page.getByText("Weekly groceries")).toBeVisible();

  await page.locator("#searchInput").fill("not found");
  await expect(page.getByText("No matching transactions")).toBeVisible();
  await page.locator("#searchInput").fill("");
  await page.getByRole("button", { name: /delete weekly groceries/i }).click();
  await expect(page.getByText("No transactions yet")).toBeVisible();
  await expect(page.locator("#expenseValue")).toContainText("0.00");
});

test("date range filters the transaction list", async ({ page }) => {
  const today = new Date();
  const todayText = today.toISOString().slice(0, 10);
  const yesterday = new Date(today.getTime() - 86400000).toISOString().slice(0, 10);
  await addTransaction(page, { description: "Yesterday spend", amount: 100, date: yesterday });
  await addTransaction(page, { description: "Today spend", amount: 200, date: todayText });

  await page.locator("#dateFrom").fill(todayText);
  await expect(page.getByText("Today spend")).toBeVisible();
  await expect(page.getByText("Yesterday spend")).toHaveCount(0);
  await page.getByRole("button", { name: /clear dates/i }).click();
  await expect(page.getByText("Yesterday spend")).toBeVisible();
});

test("saves monthly budgets and calculates remaining spend", async ({ page }) => {
  await page.locator("#monthlyBudget").fill("50000");
  await page.getByRole("button", { name: /save budget/i }).click();
  const today = new Date().toISOString().slice(0, 10);
  await addTransaction(page, { description: "Transport", amount: 12500, date: today });
  await expect(page.locator("#budgetSummary")).toContainText("12,500");
  await expect(page.locator("#budgetSummary")).toContainText("37,500");
});

test("exports and restores a validated JSON backup", async ({ page }) => {
  const today = new Date().toISOString().slice(0, 10);
  await addTransaction(page, { description: "Backup test", amount: 750, date: today });
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /^backup$/i }).click();
  const download = await downloadPromise;
  const fs = require("node:fs/promises");
  const backup = JSON.parse(await fs.readFile(await download.path(), "utf8"));
  expect(backup.app).toBe("Spendwise");
  expect(backup.transactions).toHaveLength(1);

  await page.getByRole("button", { name: /^restore$/i }).click();
  page.once("dialog", dialog => dialog.accept());
  await page.locator("#importJson").setInputFiles({
    name: "spendwise-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(backup))
  });
  await expect(page.getByText("Backup test")).toBeVisible();
});

test("keeps the dashboard within the mobile viewport", async ({ page }) => {
  if (!test.info().project.use.isMobile) test.skip();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);
});
