import { test, expect } from '@playwright/test';

// F-26: matching routes run last-registered first; fallback() hands the request to the earlier one.
const get = (page) => page.evaluate(() => fetch('/api/x').then((r) => r.text()));

test('last-registered matching route wins (specific-before-catch-all advice is backwards)', async ({ page }) => {
  await page.goto('/');
  await page.route('**/api/x', (r) => r.fulfill({ body: 'specific' })); // "specific first", as the old tip said
  await page.route('**/api/**', (r) => r.fulfill({ body: 'catch-all' }));
  expect(await get(page)).toBe('catch-all');
});

test('swapping a mock mid-test without unroute: the new handler wins, the old one does not fire', async ({ page }) => {
  await page.goto('/');
  const fired: string[] = [];
  await page.route('**/api/x', (r) => { fired.push('old'); return r.fulfill({ body: 'old' }); });
  expect(await get(page)).toBe('old');
  await page.route('**/api/x', (r) => { fired.push('new'); return r.fulfill({ body: 'new' }); });
  expect(await get(page)).toBe('new');
  expect(fired).toEqual(['old', 'new']);
});

test('route.fallback() passes the request to the previously registered handler', async ({ page }) => {
  await page.goto('/');
  await page.route('**/api/**', (r) => r.fulfill({ body: 'catch-all' }));
  await page.route('**/api/**', (r) => r.request().url().endsWith('/x') ? r.fulfill({ body: 'x-only' }) : r.fallback());
  expect(await get(page)).toBe('x-only');
  expect(await page.evaluate(() => fetch('/api/y').then((r) => r.text()))).toBe('catch-all');
});
