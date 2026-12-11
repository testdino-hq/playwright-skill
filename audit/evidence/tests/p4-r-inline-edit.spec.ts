import { test, expect, type Page } from '@playwright/test';

// Review of #32: a row's accessible name includes its textbox value, so a row located by the
// product name stops matching once the name input is cleared.
const html = `<table><tr><th>Name</th><th>SKU</th></tr>
<tr><td id="n">Wireless Keyboard 1</td><td>KB-1</td></tr></table>
<script>
const n = document.getElementById('n');
n.addEventListener('dblclick', () => { const v = n.textContent; n.innerHTML = '<input aria-label="Name">'; n.firstChild.value = v; });
</script>`;

async function edit(page: Page, row: ReturnType<Page['getByRole']>) {
  await page.setContent(html);
  const nameCell = row.getByRole('cell').first();
  await nameCell.dblclick();
  const input = nameCell.getByRole('textbox');
  await input.clear();
  await input.fill('Wireless Keyboard 1 v2', { timeout: 2000 });
  await expect(input).toHaveValue('Wireless Keyboard 1 v2');
}

test('OLD: row by product name loses the row after clear()', async ({ page }) => {
  await expect(edit(page, page.getByRole('row', { name: 'Wireless Keyboard 1' }))).rejects.toThrow(/Timeout/);
});

test('NEW: row keyed on the SKU cell survives the edit', async ({ page }) => {
  await edit(page, page.getByRole('row').filter({ has: page.getByRole('cell', { name: 'KB-1', exact: true }) }));
});
