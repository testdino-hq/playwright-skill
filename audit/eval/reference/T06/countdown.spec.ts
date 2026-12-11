import { test, expect } from '@playwright/test';
test('sale ends after ten minutes', async ({ page }) => {
  await page.clock.install();
  await page.goto('/countdown');
  await expect(page.getByText('Sale ends in 10:00')).toBeVisible();
  await page.clock.runFor(10 * 60 * 1000);
  await expect(page.getByText('Sale ended')).toBeVisible();
});
