import { test, expect, Page } from '@playwright/test';

const table = (rows: [string, string][]) => `<table><thead><tr><th>Name</th><th>SKU</th><th>Price</th></tr></thead><tbody>
${rows.map(([n, p]) => `<tr><td>${n}</td><td>SKU-${n.length}</td><td>${p}</td></tr>`).join('')}</tbody></table>`;

// F-35: the row's accessible name is all its cells' text, so an anchored name regex matches no row.
test('F-35: anchored row regex matches 0 rows even when the old name is still there (old guide)', async ({ page }) => {
  await page.setContent(table([['Wireless Keyboard', '$79.99'], ['Wireless Keyboard Pro', '$99.99']]));
  await expect(page.getByRole('row', { name: /^Wireless Keyboard$/ })).toHaveCount(0);
  await expect(page.getByRole('row', { name: /^Wireless Keyboard$/ })).not.toBeVisible(); // false green
});
test('F-35: an exact cell match detects the old name (new guide)', async ({ page }) => {
  await page.setContent(table([['Wireless Keyboard', '$79.99'], ['Wireless Keyboard Pro', '$99.99']]));
  await expect(page.getByRole('cell', { name: 'Wireless Keyboard', exact: true })).toHaveCount(1);
  await page.setContent(table([['Wireless Keyboard Pro', '$99.99']]));
  await expect(page.getByRole('cell', { name: 'Wireless Keyboard', exact: true })).toHaveCount(0);
});

// F-35: .getByRole('cell').nth(2) over all rows is ONE cell, so the old sort check reads one price.
const unsorted = table([['A', '$30.00'], ['B', '$10.00'], ['C', '$20.00']]);
test('F-35: old sort check reads a single cell and passes on an unsorted table (old guide)', async ({ page }) => {
  await page.setContent(unsorted);
  const priceCells = page.getByRole('row').filter({ hasNot: page.getByRole('columnheader') }).getByRole('cell').nth(2);
  const prices = (await priceCells.allTextContents()).map((p) => parseFloat(p.replace(/[$,]/g, '')));
  expect(prices).toHaveLength(1);
  for (let i = 1; i < prices.length; i++) expect(prices[i]).toBeGreaterThanOrEqual(prices[i - 1]); // vacuous
});

// The new guide pattern, verbatim from crud-testing.md.
const readPrices = (page: Page) => async () => {
  const rows = await page.getByRole('row').filter({ hasNot: page.getByRole('columnheader') }).all();
  return Promise.all(rows.map(async (row) => parseFloat((await row.getByRole('cell').nth(2).innerText()).replace(/[$,]/g, ''))));
};
const isSorted = (values: number[], direction: 1 | -1) =>
  values.length > 1 && values.every((v, i) => i === 0 || direction * (v - values[i - 1]) >= 0);

test('F-35: new sort check reads every row and fails on an unsorted table', async ({ page }) => {
  await page.setContent(unsorted);
  expect(await readPrices(page)()).toEqual([30, 10, 20]);
  await expect(expect.poll(async () => isSorted(await readPrices(page)(), 1), { timeout: 1000 }).toBe(true)).rejects.toThrow();
});
test('F-35: new sort check passes once the table re-renders sorted', async ({ page }) => {
  await page.setContent(unsorted + `<script>setTimeout(() => { const b = document.querySelector('tbody');
    [...b.rows].sort((x, y) => parseFloat(x.cells[2].textContent.slice(1)) - parseFloat(y.cells[2].textContent.slice(1))).forEach((r) => b.append(r)); }, 300);</script>`);
  await expect.poll(async () => isSorted(await readPrices(page)(), 1)).toBe(true);
});

// F-35 fixture teardown: request.delete on an already-deleted product returns 404 without throwing.
test('F-35: request.delete does not throw on 404', async ({ playwright }) => {
  const http = await import('node:http');
  const server = http.createServer((_, res) => { res.statusCode = 404; res.end(); });
  await new Promise<void>((r) => server.listen(0, r));
  const api = await playwright.request.newContext({ baseURL: `http://localhost:${(server.address() as any).port}` });
  const res = await api.delete('/api/products/already-deleted');
  expect(res.status()).toBe(404);
  await api.dispose();
  server.close();
});
