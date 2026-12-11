import { test, expect } from '@playwright/test';
test.describe('admin', () => {
  test.use({ storageState: '.auth/admin.json' });
  test('sees the admin panel link', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByRole('link', { name: 'Admin panel' })).toBeVisible();
  });
});
test.describe('viewer', () => {
  test.use({ storageState: '.auth/viewer.json' });
  test('does not see the admin panel link', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Admin panel' })).toHaveCount(0);
  });
});
