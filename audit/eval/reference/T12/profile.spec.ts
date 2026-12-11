import { test, expect } from '@playwright/test';
test('save sends the new name', async ({ page }) => {
  await page.goto('/profile');
  await page.getByLabel('Display name').fill('Robin');
  const requestPromise = page.waitForRequest((r) => r.url().endsWith('/api/profile') && r.method() === 'PATCH');
  await page.getByRole('button', { name: 'Save' }).click();
  expect((await requestPromise).postDataJSON()).toEqual({ displayName: 'Robin' });
});
