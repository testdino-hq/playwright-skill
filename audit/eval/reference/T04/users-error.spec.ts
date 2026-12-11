import { test, expect } from '@playwright/test';
test('shows an error when the API fails', async ({ page }) => {
  await page.route('**/api/users', (route) => route.fulfill({ status: 500, json: { error: 'boom' } }));
  await page.goto('/users');
  await expect(page.getByRole('alert')).toHaveText('Could not load users');
});
