import { test, expect, type Page } from '@playwright/test';

// F-76: the table also holds a product another worker seeded; newest rows render first.
const table = (skus: string[]) => `<table>
  <tr><th><input type="checkbox" aria-label="Select all"></th><th>SKU</th></tr>
  ${skus.map((s) => `<tr><td><input type="checkbox" aria-label="Select ${s}"></td><td>${s}</td></tr>`).join('')}
</table>`;
const mine = ['BULK-1-0-1', 'BULK-2-0-1', 'BULK-3-0-1'];
const foreign = 'KB-1-99'; // seeded by a test in worker 1, after ours
const rowFor = (page: Page, sku: string) =>
  page.getByRole('row').filter({ has: page.getByRole('cell', { name: sku, exact: true }) });

test('OLD: rows.nth(0..2) selects the other worker\'s product', async ({ page }) => {
  await page.setContent(table([foreign, ...mine]));
  const rows = page.getByRole('row').filter({ hasNot: page.getByRole('columnheader') });
  for (const i of [0, 1, 2]) await rows.nth(i).getByRole('checkbox').check();
  await expect(rowFor(page, foreign).getByRole('checkbox')).toBeChecked();
  await expect(rowFor(page, mine[2]).getByRole('checkbox')).not.toBeChecked();
});

test('NEW: rowFor(sku) selects exactly this test\'s products', async ({ page }) => {
  await page.setContent(table([foreign, ...mine]));
  for (const sku of mine) await rowFor(page, sku).getByRole('checkbox').check();
  await expect(rowFor(page, foreign).getByRole('checkbox')).not.toBeChecked();
  for (const sku of mine) await expect(rowFor(page, sku).getByRole('checkbox')).toBeChecked();
});
