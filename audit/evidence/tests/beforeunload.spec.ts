import { test, expect } from '@playwright/test';

const html = `<input aria-label="Product name"><a href="/">Dashboard</a>
<script>document.querySelector('input').addEventListener('input', () => {
  window.onbeforeunload = (e) => { e.preventDefault(); e.returnValue = 'You have unsaved changes'; };
});</script>`;

test('F-02 crud: listener registered after the click never sees beforeunload (old order)', async ({ page }) => {
  await page.goto('/');
  await page.setContent(html);
  await page.getByLabel('Product name').fill('Modified Name');
  let seen = false;
  await page.getByRole('link', { name: 'Dashboard' }).click();
  page.on('dialog', async (d) => { seen = true; await d.dismiss(); });
  await page.waitForTimeout(500);
  expect(seen).toBe(false);
});

test('F-02 crud fix: listener before the click sees beforeunload; message is empty', async ({ page }) => {
  await page.goto('/');
  await page.setContent(html);
  await page.getByLabel('Product name').fill('Modified Name');
  const dialogs: { type: string; message: string }[] = [];
  page.on('dialog', async (dialog) => {
    dialogs.push({ type: dialog.type(), message: dialog.message() });
    await dialog.dismiss();
  });
  await page.getByRole('link', { name: 'Dashboard' }).click();
  await expect.poll(() => dialogs.map((d) => d.type)).toEqual(['beforeunload']);
  console.log('BEFOREUNLOAD message=' + JSON.stringify(dialogs[0].message));
  await expect(page.getByLabel('Product name')).toHaveValue('Modified Name');
});
