import { test, expect } from '@playwright/test';

// F-60: cy.intercept('GET', ...) filters by method; page.route matches every method.
test('OLD: page.route without a method check also fulfils a POST', async ({ page }) => {
  await page.route('**/api/**', (route) => route.fulfill({ json: { mocked: true } }));
  await page.goto('http://localhost:4321/');
  const post = await page.evaluate(() => fetch('/api/items', { method: 'POST' }).then((r) => r.json()));
  expect(post).toEqual({ mocked: true });
});

test('NEW: method check plus fallback() lets other methods through', async ({ page }) => {
  // Stand-in for the real backend; registered first, so it runs only when the mock falls back
  await page.route('**/api/**', (route) => route.fulfill({ status: 201, json: { real: true } }));
  await page.route('**/api/**', (route) =>
    route.request().method() === 'GET' ? route.fulfill({ json: { mocked: true } }) : route.fallback());
  await page.goto('http://localhost:4321/');
  const [get, post] = await page.evaluate(() => Promise.all([
    fetch('/api/items').then((r) => r.json()),
    fetch('/api/items', { method: 'POST' }).then((r) => r.json()),
  ]));
  expect(get).toEqual({ mocked: true });
  expect(post).toEqual({ real: true });
});

// The body race: the click resolves before the app sends its request.
const form = `<label>Product name <input id="n"></label>
<button onclick="setTimeout(() => fetch('/api/products', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: document.getElementById('n').value }) }), 50)">Create product</button>`;

test('OLD: body captured in the route handler is not there right after click()', async ({ page }) => {
  let requestBody: unknown;
  await page.route('**/api/products', (route) => {
    requestBody = route.request().postDataJSON();
    return route.fulfill({ status: 201, json: { id: 3 } });
  });
  await page.goto('http://localhost:4321/');
  await page.setContent(form);
  await page.getByLabel('Product name').fill('Doohickey');
  await page.getByRole('button', { name: 'Create product' }).click();
  expect(requestBody).toBeUndefined();
});

test('NEW: waitForRequest started before the click gets the body', async ({ page }) => {
  await page.route('**/api/products', (route) => route.fulfill({ status: 201, json: { id: 3 } }));
  await page.goto('http://localhost:4321/');
  await page.setContent(form);
  await page.getByLabel('Product name').fill('Doohickey');
  const requestPromise = page.waitForRequest('**/api/products');
  await page.getByRole('button', { name: 'Create product' }).click();
  expect((await requestPromise).postDataJSON()).toEqual({ name: 'Doohickey' });
});

test('OLD, sync submit: the body is still not captured when click() resolves', async ({ page }) => {
  let requestBody: unknown;
  await page.route('**/api/products', (route) => {
    requestBody = route.request().postDataJSON();
    return route.fulfill({ status: 201, json: { id: 3 } });
  });
  await page.goto('http://localhost:4321/');
  await page.setContent(form.replace('setTimeout(() => fetch', '(() => fetch').replace('), 50)', ')()'));
  await page.getByLabel('Product name').fill('Doohickey');
  await page.getByRole('button', { name: 'Create product' }).click();
  expect(requestBody).toBeUndefined();
});
