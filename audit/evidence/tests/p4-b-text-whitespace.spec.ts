import { test, expect } from '@playwright/test';

// F-40 (assertions-and-waiting.md): toHaveText normalizes surrounding whitespace,
// so "  Dashboard  " (and newlines/tabs around it) matches 'Dashboard'.
test("toHaveText('Dashboard') passes on padded text", async ({ page }) => {
  await page.setContent('<h1>  Dashboard  </h1><h2>\n\t Dashboard\n </h2>');
  await expect(page.locator('h1')).toHaveText('Dashboard');
  await expect(page.locator('h2')).toHaveText('Dashboard');
});
