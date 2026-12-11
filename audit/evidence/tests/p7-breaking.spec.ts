import { test, expect } from '@playwright/test';

// F-49: the 1.66 breaking changes the guides describe. On 1.65.1 each of these fails.
test('a cookie added with a url gets the RFC 6265 default path', async ({ context }) => {
  await context.addCookies([{ name: 'a', value: '1', url: 'https://example.com/api/login' }]);
  const [cookie] = await context.cookies('https://example.com/api/login');
  expect(cookie.path).toBe('/api');
});

test('locator.waitForFunction awaits an async predicate that resolves false', async ({ page }) => {
  await page.setContent('<div>Loading</div>');
  await expect(
    page.locator('div').waitForFunction(async (el) => el.textContent === 'Ready', undefined, { timeout: 1000 }),
  ).rejects.toThrow(/Timeout/);
});

test('aria snapshots mark required controls and use the option label', async ({ page }) => {
  await page.setContent(`<label>Email <input required></label>
    <select aria-label="Plan"><option label="Pro plan">pro</option></select>`);
  const snapshot = await page.locator('body').ariaSnapshot();
  expect(snapshot).toContain('- textbox "Email" [required]');
  expect(snapshot).toContain('- option "Pro plan" [selected]');
});
