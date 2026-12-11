import { test, expect } from '@playwright/test';

// F-63 (nextjs hydration): a server-rendered button is clickable before React hydrates it, so
// click() doesn't wait for hydration. Simulated hydration attaches handlers and logs a mismatch
// error 500 ms after load.
const ssr = `<button>Get started</button><button>Increment</button><span data-testid="counter-value">0</span>
<script>setTimeout(() => {
  console.error('Hydration failed because the server rendered HTML didn\\'t match the client.');
  let n = 0; const c = document.querySelector('[data-testid=counter-value]');
  document.querySelectorAll('button')[1].onclick = () => { c.textContent = String(++n); };
}, 500);</script>`;

test.beforeEach(async ({ page }) => {
  await page.route('http://localhost:4321/', (r) => r.fulfill({ contentType: 'text/html', body: ssr }));
});

test('OLD: clicking "Get started" returns before hydration, so the mismatch is missed', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('http://localhost:4321/');
  await page.getByRole('button', { name: 'Get started' }).click();
  expect(errors.filter((e) => e.includes('Hydration'))).toEqual([]); // false green
});

test('OLD: a click before hydration is lost, so the counter stays 0', async ({ page }) => {
  await page.goto('http://localhost:4321/');
  await page.getByRole('button', { name: 'Increment' }).click();
  await expect(page.getByTestId('counter-value')).toHaveText('0');
  await page.waitForTimeout(800); // evidence only: confirm nothing changes later
  await expect(page.getByTestId('counter-value')).toHaveText('0');
});

test('NEW: retry the click until the client handler responds, then check the console', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('http://localhost:4321/');
  await expect(async () => {
    await page.getByRole('button', { name: 'Increment' }).click();
    await expect(page.getByTestId('counter-value')).not.toHaveText('0', { timeout: 1000 });
  }).toPass();
  expect(errors.filter((e) => e.includes('Hydration'))).toHaveLength(1); // the mismatch is caught
});
