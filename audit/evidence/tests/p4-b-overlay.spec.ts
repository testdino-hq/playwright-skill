import { test, expect } from '@playwright/test';

// F-37 (common-pitfalls.md): `if (await alert.count() > 0)` checks once and does not wait,
// so an overlay that shows up a moment later is never dismissed. addLocatorHandler is.
const page300ms = `<h1>Dashboard</h1><button onclick="window.refreshed = true">Refresh</button>
  <script>setTimeout(() => document.body.insertAdjacentHTML('beforeend',
    '<div role=alert style="position:fixed;inset:0;background:#fff">Promo <button onclick="this.parentNode.remove()">Dismiss</button></div>'), 300);</script>`;

test('old GOOD pattern: count() misses a late overlay and the click is blocked', async ({ page }) => {
  await page.setContent(page300ms);
  expect(await page.getByRole('alert').count()).toBe(0); // so the dismiss branch is skipped
  await page.waitForTimeout(500);
  await expect(page.getByRole('button', { name: 'Refresh' }).click({ timeout: 1000 })).rejects.toThrow(/intercepts pointer events/);
});

test('addLocatorHandler dismisses the overlay whenever it appears', async ({ page }) => {
  await page.addLocatorHandler(page.getByRole('alert'), async () => {
    await page.getByRole('button', { name: 'Dismiss' }).click();
  });
  await page.setContent(page300ms);
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Refresh' }).click();
  expect(await page.evaluate(() => (window as any).refreshed)).toBe(true);
  await expect(page.getByRole('alert')).toHaveCount(0);
});
