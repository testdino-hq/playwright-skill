import { test, expect } from '@playwright/test';

test('F-02 cli: waitForEvent(close) on an already-closed popup', async ({ page }) => {
  await page.goto('/');
  await page.setContent(`<a href="#" onclick="window.open('about:blank#x')">open</a>`);
  const popupPromise = page.waitForEvent('popup');
  await page.getByText('open').click();
  const popup = await popupPromise;
  await popup.evaluate(() => window.close());
  await expect.poll(() => popup.isClosed()).toBe(true);
  const r = await popup.waitForEvent('close', { timeout: 2000 }).then(() => 'resolved', (e) => 'rejected: ' + String(e).split('\n')[0]);
  expect(r).toContain('Timeout');
});
