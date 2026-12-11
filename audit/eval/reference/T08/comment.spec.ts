import { test, expect } from '@playwright/test';
test('renders HTML in a comment as text', async ({ page }) => {
  const payload = '<img src=x onerror="window.__xss = true">';
  await page.goto('/comment');
  await page.getByLabel('Comment').fill(payload);
  await page.getByRole('button', { name: 'Post' }).click();
  await expect(page.getByRole('listitem')).toHaveText(payload);
  expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
});
