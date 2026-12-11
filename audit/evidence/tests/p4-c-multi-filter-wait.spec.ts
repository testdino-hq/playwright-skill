import { test, expect } from '@playwright/test';

// F-75: with two auto-applying filters, a broad wait can resolve on the first filter's slow response.
async function setup(page) {
  await page.goto('/');
  await page.route('**/api/products?*', async (route) => {
    // Electronics-only answers after 150 ms (after the next wait is registered); the combined request takes 500 ms.
    const u = new URL(route.request().url());
    await new Promise((r) => setTimeout(r, u.searchParams.get('category') === 'electronics' ? 150 : 500));
    await route.fulfill({ json: { category: u.searchParams.get('category') } });
  });
  await page.setContent(`
    <label><input type=checkbox value=electronics>Electronics</label>
    <label><input type=checkbox value=clothing>Clothing</label>
    <script>for (const c of document.querySelectorAll('input')) c.onchange = () => {
      const v = [...document.querySelectorAll('input:checked')].map((i) => i.value).join(',');
      fetch('/api/products?category=' + v);
    };</script>`);
}

test('OLD broad wait resolves with the stale Electronics response', async ({ page }) => {
  await setup(page);
  await page.getByLabel('Electronics').check();
  const responsePromise = page.waitForResponse('**/api/products?*');
  await page.getByLabel('Clothing').check();
  expect((await (await responsePromise).json()).category).toBe('electronics'); // stale: the test would assert too early
});

test('NEW predicate always resolves with the Clothing request', async ({ page }) => {
  await setup(page);
  await page.getByLabel('Electronics').check();
  const responsePromise = page.waitForResponse((r) => r.url().includes('/api/products?') && /clothing/i.test(r.url()));
  await page.getByLabel('Clothing').check();
  expect((await (await responsePromise).json()).category).toBe('electronics,clothing');
});
