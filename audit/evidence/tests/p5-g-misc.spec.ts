import { test, expect } from '@playwright/test';

// F-69 wording checks on Playwright 1.65.1.
test('css:light still parses and does not pierce shadow roots', async ({ page }) => {
  await page.setContent(`<div id="host"></div><span class="x">light</span>
    <script>host.attachShadow({ mode: 'open' }).innerHTML = '<span class="x">shadow</span>';</script>`);
  await expect(page.locator('css:light=.x')).toHaveCount(1);
  await expect(page.locator('.x')).toHaveCount(2);
});

test('pickLocator() in a headless run waits for a click that never comes', async ({ page }) => {
  await page.setContent('<button>Pay</button>');
  const result = await Promise.race([
    page.pickLocator().then(() => 'picked'),
    new Promise((r) => setTimeout(() => r('still waiting after 3s'), 3000)),
  ]);
  expect(result).toBe('still waiting after 3s');
  await page.cancelPickLocator();
});

test('/accept/i does not match a translated label', async ({ page }) => {
  await page.setContent('<button>Aceptar</button>');
  await expect(page.getByRole('button', { name: /accept/i })).toHaveCount(0);
});
