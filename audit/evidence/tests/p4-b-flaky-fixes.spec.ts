import { test, expect } from '@playwright/test';

// F-36 (flaky-tests.md "FIX 2"): toHaveCount after a click retries until the API data
// arrives; it does not need waitForResponse to be stable.
test('toHaveCount waits for slow API data after a click', async ({ page }) => {
  await page.route('**/api/users', async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.fulfill({ json: Array.from({ length: 20 }, (_, i) => `u${i}`) });
  });
  await page.setContent(`<button>Load More</button><ul></ul>
    <script>document.querySelector('button').onclick = async () => {
      const users = await (await fetch('http://localhost:4321/api/users')).json();
      document.querySelector('ul').innerHTML = users.map((u) => '<li>' + u + '</li>').join('');
    };</script>`);
  await page.getByRole('button', { name: 'Load More' }).click();
  await expect(page.getByRole('listitem')).toHaveCount(20);
});

// F-36 ("FIX 3"): actions wait for an element to be stable; toBeVisible does not.
const animatedModal = `<style>
  @keyframes slide { from { transform: translateX(-400px) } to { transform: none } }
  [role=dialog] { animation: slide 1s linear; }</style>
  <button id=open>Open</button><div id=host></div>
  <script>document.getElementById('open').onclick = () => {
    document.getElementById('host').innerHTML =
      '<div role=dialog><button onclick="window.confirmed = true">Confirm</button></div>';
  };</script>`;

test('click during the slide-in animation still hits Confirm', async ({ page }) => {
  await page.setContent(animatedModal);
  await page.getByRole('button', { name: 'Open' }).click();
  await page.getByRole('button', { name: 'Confirm' }).click();
  expect(await page.evaluate(() => (window as any).confirmed)).toBe(true);
});

test('toBeVisible passes while the dialog is still moving', async ({ page }) => {
  await page.setContent(animatedModal);
  await page.getByRole('button', { name: 'Open' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const a = await page.getByRole('dialog').boundingBox();
  await page.waitForTimeout(200);
  const b = await page.getByRole('dialog').boundingBox();
  expect(a!.x).not.toBe(b!.x);
});
