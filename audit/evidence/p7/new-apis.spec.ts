import { test, expect } from '@playwright/test';

test.describe('locateOnlyVisible', () => {
  test.use({ locateOnlyVisible: true });
  test('visible items', async ({ page }) => {
    await page.setContent('<div hidden>One</div><div>Two</div><div>Three</div>');
    await expect(page.locator('div')).toHaveCount(2);
    await expect(page.locator('div').first()).toHaveText('Two');
  });
});

test('crash-like error gets the larger retry count', async ({}, testInfo) => {
  console.log(`RESULT retry=${testInfo.retry}`);
  if (testInfo.retry < 3) throw new Error('Target crashed');
});

test('plain assertion error gets one retry', async ({}, testInfo) => {
  console.log(`RESULT plain retry=${testInfo.retry}`);
  throw new Error('boom');
});
