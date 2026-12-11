import { test as setup, expect } from '@playwright/test';
const authFile = 'playwright/.auth/user.json';
setup('authenticate', async ({ page }) => {
  await page.goto('/set-cookie');
  await page.goto('/whoami');
  await expect(page.locator('body')).toHaveText('cookie=sid=abc');
  await page.context().storageState({ path: authFile });
});
