import { test, expect } from '@playwright/test';

// F-42: the guide said fill() does nothing on contenteditable.
test('F-42: fill() works on a contenteditable element', async ({ page }) => {
  await page.setContent(`<div data-testid="editor" contenteditable="true"></div>`);
  await page.getByTestId('editor').fill('Hello world');
  await expect(page.getByTestId('editor')).toHaveText('Hello world');
});

test('F-42: fill() fires input events but no key events', async ({ page }) => {
  await page.setContent(`<div data-testid="editor" contenteditable="true"></div>
    <script>window.ev = { keydown: 0, input: 0, beforeinput: 0 };
    for (const t of Object.keys(window.ev)) document.querySelector('[data-testid=editor]').addEventListener(t, () => window.ev[t]++);</script>`);
  await page.getByTestId('editor').fill('Hi');
  const ev = await page.evaluate(() => (window as any).ev);
  expect(ev.keydown).toBe(0);
  expect(ev.input).toBeGreaterThan(0);
  await page.getByTestId('editor').pressSequentially('!');
  expect((await page.evaluate(() => (window as any).ev)).keydown).toBe(1);
});

test('F-42: fill() on a non-editable wrapper throws instead of doing nothing', async ({ page }) => {
  await page.setContent(`<div data-testid="editor"><div contenteditable="true"></div></div>`);
  await expect(page.getByTestId('editor').fill('x', { timeout: 2000 })).rejects.toThrow(/not an <input>, <textarea>, <select> or \[contenteditable\]/);
});
