import { test, expect } from '@playwright/test';

// F-38: a one-shot ariaSnapshot() read races content that renders after the dialog opens.
const html = `<button onclick="
  const d = document.createElement('div'); d.setAttribute('role','dialog'); d.setAttribute('aria-label','Checkout');
  d.innerHTML = '<h2>Checkout</h2>'; document.body.append(d);
  setTimeout(() => { const b = document.createElement('button'); b.textContent = 'Apply coupon'; d.append(b); }, 300);
">Open checkout</button>`;

test('OLD: one-shot ariaSnapshot() + toContain misses late content', async ({ page }) => {
  await page.setContent(html);
  await page.getByRole('button', { name: 'Open checkout' }).click();
  const tree = await page.getByRole('dialog', { name: 'Checkout' }).ariaSnapshot();
  expect(tree).not.toContain('button "Apply coupon"'); // the guide's assertion would have failed here
});

test('NEW: toMatchAriaSnapshot retries until the structure matches', async ({ page }) => {
  await page.setContent(html);
  await page.getByRole('button', { name: 'Open checkout' }).click();
  await expect(page.getByRole('dialog', { name: 'Checkout' })).toMatchAriaSnapshot(`
    - heading "Checkout"
    - button "Apply coupon"
  `);
});

test('F-15: mode "summary" is not a valid ariaSnapshot mode', async ({ page }) => {
  await page.setContent('<h1>x</h1>');
  // @ts-expect-error 'summary' is not in the mode union ("ai" | "default")
  const r = await page.locator('body').ariaSnapshot({ mode: 'summary' }).then(() => 'ok', (e) => String(e));
  console.log('summary mode result:', r.slice(0, 160));
});
