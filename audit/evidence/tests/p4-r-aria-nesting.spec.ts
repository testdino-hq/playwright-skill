import { test, expect } from '@playwright/test';

// Review of #32: toMatchAriaSnapshot matches structure, so a template with heading and button as
// siblings fails when the button is inside a named group in the real tree.
const html = `<div role="dialog" aria-label="Checkout"><h2>Checkout</h2>
<form aria-label="Coupon"><button>Apply coupon</button></form></div>`;

test('flat template fails when the button sits in a named form', async ({ page }) => {
  await page.setContent(html);
  await expect(expect(page.getByRole('dialog')).toMatchAriaSnapshot(`
    - heading "Checkout"
    - button "Apply coupon"
  `, { timeout: 1000 })).rejects.toThrow();
});

test('template that mirrors the nesting passes', async ({ page }) => {
  await page.setContent(html);
  await expect(page.getByRole('dialog')).toMatchAriaSnapshot(`
    - heading "Checkout"
    - form "Coupon":
      - button "Apply coupon"
  `);
});
