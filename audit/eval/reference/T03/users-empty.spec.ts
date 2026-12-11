import { test, expect } from '@playwright/test';
test('shows the empty state', async ({ page }) => {
  await page.route('**/api/users', (route) => route.fulfill({ json: [] }));
  await page.goto('/users');
  await expect(page.getByText('No users yet')).toBeVisible();
});
