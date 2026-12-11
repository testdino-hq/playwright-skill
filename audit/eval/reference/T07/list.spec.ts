import { test, expect } from '@playwright/test';
test('shows all five items', async ({ page }) => {
  await page.goto('/list');
  await expect(page.locator('#items li')).toHaveCount(5);
});
