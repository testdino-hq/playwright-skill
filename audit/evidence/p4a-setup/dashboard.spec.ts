import { test, expect } from '@playwright/test';
test('starts authenticated from the setup project state', async ({ page }) => {
  await page.goto('/whoami');
  await expect(page.locator('body')).toHaveText('cookie=sid=abc');
});
