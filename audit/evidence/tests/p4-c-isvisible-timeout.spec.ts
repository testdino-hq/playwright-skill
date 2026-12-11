import { test, expect } from '@playwright/test';

// F-30: isVisible() ignores its timeout option; waitFor({ timeout }) actually waits.
const html = `<script>setTimeout(() => { const b = document.createElement('button'); b.textContent = 'Authorize'; document.body.append(b); }, 300);</script>`;

test('OLD: isVisible({ timeout }) returns false for a button that appears at 300 ms', async ({ page }) => {
  await page.setContent(html);
  const btn = page.getByRole('button', { name: 'Authorize' });
  // @ts-ignore the option is deprecated and ignored
  expect(await btn.isVisible({ timeout: 3000 }).catch(() => false)).toBe(false);
});

test('NEW: waitFor({ timeout }) sees it', async ({ page }) => {
  await page.setContent(html);
  const btn = page.getByRole('button', { name: 'Authorize' });
  expect(await btn.waitFor({ timeout: 3000 }).then(() => true, () => false)).toBe(true);
});
