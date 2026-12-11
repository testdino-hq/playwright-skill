import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// F-39: #767676 on white is about 4.54:1, so it passes AA (4.5:1) and fails AAA (7:1).
const html = `<main><h1>Display</h1><p style="color:#767676;background:#fff;font-size:16px">Body text at AA contrast only</p></main>`;

test('OLD: wcag2aaa tag + color-contrast rule reports no violation on AA-only text', async ({ page }) => {
  await page.setContent(html);
  const results = await new AxeBuilder({ page }).withTags(['wcag2aaa']).withRules(['color-contrast']).analyze();
  expect(results.violations).toEqual([]);
});

test('NEW: color-contrast-enhanced flags AA-only text', async ({ page }) => {
  await page.setContent(html);
  const results = await new AxeBuilder({ page }).withRules(['color-contrast-enhanced']).analyze();
  expect(results.violations.map((v) => v.id)).toEqual(['color-contrast-enhanced']);
});

test('NEW: color-contrast-enhanced passes 7:1 text', async ({ page }) => {
  await page.setContent(`<main><h1>Display</h1><p style="color:#595959;background:#fff">Body text at AAA contrast</p></main>`);
  const results = await new AxeBuilder({ page }).withRules(['color-contrast-enhanced']).analyze();
  expect(results.violations).toEqual([]);
});
