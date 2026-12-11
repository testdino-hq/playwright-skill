import { test, expect, devices } from '@playwright/test';

// F-04 fix: a device preset without defaultBrowserType is allowed inside a describe.
const { defaultBrowserType, ...iPad } = devices['iPad Pro 11'];
const { defaultBrowserType: _, ...pixel } = devices['Pixel 7'];

test.describe('iPad', () => {
  test.use(iPad);
  test('gets the iPad viewport and touch', async ({ page }) => {
    expect(page.viewportSize()).toEqual(iPad.viewport);
    expect(await page.evaluate(() => navigator.maxTouchPoints > 0)).toBe(true);
  });
});

test.describe('Pixel 7', () => {
  test.use(pixel);
  test('gets the Pixel viewport and mobile UA', async ({ page }) => {
    expect(page.viewportSize()).toEqual(pixel.viewport);
    expect(await page.evaluate(() => navigator.userAgent)).toContain('Pixel 7');
  });
});
