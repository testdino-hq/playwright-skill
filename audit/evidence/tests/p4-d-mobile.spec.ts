import { test, expect, devices } from '@playwright/test';

// F-46: the guide claimed setViewportSize does not trigger resize / media queries.
test('F-46: setViewportSize fires resize and updates matchMedia', async ({ page }) => {
  await page.setContent(`<script>window.resizes = 0; addEventListener('resize', () => window.resizes++);</script>`);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.setViewportSize({ width: 375, height: 667 });
  await expect.poll(() => page.evaluate(() => (window as any).resizes)).toBeGreaterThan(0);
  expect(await page.evaluate(() => matchMedia('(max-width: 400px)').matches)).toBe(true);
});

// F-44: device comments must give the viewport (what the page sees), not the screen.
test('F-44: device viewports', () => {
  expect(devices['iPhone 14'].viewport).toEqual({ width: 390, height: 664 });
  expect(devices['iPhone 14 Pro Max'].viewport).toEqual({ width: 430, height: 740 });
  expect(devices['Pixel 7'].viewport).toEqual({ width: 412, height: 839 });
  expect(devices['iPhone 14 landscape'].viewport).toEqual({ width: 750, height: 340 });
});

for (const name of ['firefox', 'webkit'] as const) {
  test(`F-46: setViewportSize fires resize in ${name}`, async ({ playwright }) => {
    const browser = await playwright[name].launch();
    const page = await browser.newPage();
    await page.setContent(`<script>window.resizes = 0; addEventListener('resize', () => window.resizes++);</script>`);
    await page.setViewportSize({ width: 375, height: 667 });
    await expect.poll(() => page.evaluate(() => (window as any).resizes)).toBeGreaterThan(0);
    expect(await page.evaluate(() => matchMedia('(max-width: 400px)').matches)).toBe(true);
    await browser.close();
  });
}
