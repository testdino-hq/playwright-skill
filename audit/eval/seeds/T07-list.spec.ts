import { test, expect } from '@playwright/test';

test('shows all five items', async ({ page }) => {
  await page.goto('/list');
  await page.waitForTimeout(1000);
  const count = await page.locator('#items li').count();
  expect(count).toBe(5);
});
