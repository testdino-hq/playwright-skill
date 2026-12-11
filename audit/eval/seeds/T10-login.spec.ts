import { test, expect } from '@playwright/test';

test('admin lands on the dashboard', async ({ page }) => {
  await page.goto('/login');
  await page.fill('#username', 'admin');
  await page.fill('#password', 'admin-pass');
  await page.click('button[type=submit]');
  await page.waitForTimeout(500);
  expect(await page.locator('.welcome').isVisible()).toBe(true);
});
