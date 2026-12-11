import { test, expect } from '@playwright/test';
test('shows loading, then the list', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  await page.route('**/api/users', async (route) => { await gate; await route.continue(); });
  await page.goto('/users');
  await expect(page.getByRole('status')).toHaveText('Loading users…');
  release();
  await expect(page.getByRole('listitem')).toHaveCount(3);
  await expect(page.getByRole('status')).toHaveCount(0);
});
