import { test, expect } from '@playwright/test';
test('admin lands on the dashboard', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Username').fill('admin');
  await page.getByLabel('Password').fill('admin-pass');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.locator('.welcome')).toHaveText('Welcome, admin');
});
