import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
test('exports orders as CSV', async ({ page }) => {
  await page.goto('/export');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Export CSV' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('report.csv');
  const csv = await readFile(await download.path(), 'utf8');
  for (const name of ['Alpha', 'Beta', 'Gamma']) expect(csv).toContain(name);
});
