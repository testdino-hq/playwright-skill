import { test, expect } from '@playwright/test';

const KILL_ANIM = '*, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; }';
const page1 = `<style>#b { transition: opacity 5s; }</style><div id="b">x</div>`;
const duration = (page: any) => page.evaluate(() => getComputedStyle(document.getElementById('b')!).transitionDuration);

// F-31: a style tag added before goto is discarded by the navigation.
test('F-31: addStyleTag before goto is lost (old guide order)', async ({ page }) => {
  await page.route('**/todo', (r) => r.fulfill({ contentType: 'text/html', body: page1 }));
  await page.addStyleTag({ content: KILL_ANIM });
  await page.goto('/todo');
  expect(await duration(page)).toBe('5s');
});
test('F-31: addStyleTag after goto applies (new guide order)', async ({ page }) => {
  await page.route('**/todo', (r) => r.fulfill({ contentType: 'text/html', body: page1 }));
  await page.goto('/todo');
  await page.addStyleTag({ content: KILL_ANIM });
  expect(await duration(page)).toBe('0s');
});

// F-32: a window.Notification mock installed with evaluate before goto is lost.
const notifPage = `<script>window.perm = typeof Notification === 'undefined' ? 'none' : Notification.permission;</script>`;
test('F-32: evaluate mock before goto is lost (old guide)', async ({ page }) => {
  await page.route('**/n', (r) => r.fulfill({ contentType: 'text/html', body: notifPage }));
  await page.goto('/n');
  await page.evaluate(() => { (window as any).Notification = { permission: 'granted', requestPermission: async () => 'granted' }; });
  await page.goto('/n');
  expect(await page.evaluate(() => (window as any).perm)).not.toBe('granted');
});
test('F-32: addInitScript mock survives navigation (new guide)', async ({ page }) => {
  await page.route('**/n', (r) => r.fulfill({ contentType: 'text/html', body: notifPage }));
  await page.addInitScript(() => { (window as any).Notification = { permission: 'granted', requestPermission: async () => 'granted' }; });
  await page.goto('/n');
  expect(await page.evaluate(() => (window as any).perm)).toBe('granted');
});

// F-33: name matching is substring by default, so 'Admin' also matches 'Administrator'.
const options = `<div role="listbox"><div role="option">Admin</div><div role="option">Administrator</div></div>`;
test('F-33: name without exact matches two options', async ({ page }) => {
  await page.setContent(options);
  await expect(page.getByRole('option', { name: 'Admin' })).toHaveCount(2);
  await expect(page.getByRole('option', { name: 'Admin' }).click({ timeout: 1000 })).rejects.toThrow(/strict mode violation/);
});
test('F-33: exact: true matches one option', async ({ page }) => {
  await page.setContent(options);
  await expect(page.getByRole('option', { name: 'Admin', exact: true })).toHaveCount(1);
});
