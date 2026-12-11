import { test, expect, type Page } from '@playwright/test';

// F-05: the corrected recipe must fail on a vulnerable page and pass on escaping and sanitizing pages.
const PAYLOADS = ['<script>alert("xss")</script>', '<img src=x onerror=alert("xss")>', '<svg onload=alert("xss")>'];
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const apps = {
  vulnerable: (p: string) => p,
  escaping: (p: string) => escape(p),
  sanitizing: (p: string) => p.replace(/<[^>]*>/g, ''),
};

async function recipe(page: Page, render: string) {
  const dialogs: string[] = [];
  page.on('dialog', (d) => { dialogs.push(d.message()); return d.dismiss(); });
  await page.route('**/profile', (r) => r.fulfill({ contentType: 'text/html', body: `<p data-testid="display-name">${render}</p>` }));
  await page.goto('/profile');
  const displayName = page.getByTestId('display-name');
  await expect(displayName).toBeAttached();
  await expect(displayName.locator('script, img, svg, iframe, object, embed, [onerror], [onload]')).toHaveCount(0, { timeout: 1000 });
  expect(dialogs).toEqual([]);
}

for (const payload of PAYLOADS) {
  test(`recipe fails on vulnerable app: ${payload}`, async ({ page }) => {
    test.fail();
    await recipe(page, apps.vulnerable(payload));
  });
  for (const kind of ['escaping', 'sanitizing'] as const) {
    test(`recipe passes on ${kind} app: ${payload}`, async ({ page }) => {
      await recipe(page, apps[kind](payload));
    });
  }
}

// URL-parameter variant: a secure app echoes the query as text; only a script element or a dialog is a failure.
for (const [kind, vulnerable] of [['vulnerable', true], ['escaping', false]] as const) {
  test(`url recipe ${vulnerable ? 'fails' : 'passes'} on ${kind} app`, async ({ page }) => {
    if (vulnerable) test.fail();
    const q = '<script>alert("xss")</script>';
    const dialogs: string[] = [];
    page.on('dialog', (d) => { dialogs.push(d.message()); return d.dismiss(); });
    await page.route('**/search*', (r) => r.fulfill({ contentType: 'text/html',
      body: `<input aria-label="Search" value="${escape(q).replace(/"/g, '&quot;')}"><p>Results for ${vulnerable ? q : escape(q)}</p>` }));
    await page.goto(`/search?q=${encodeURIComponent(q)}`);
    await expect(page.getByRole('textbox', { name: 'Search' })).toHaveValue(q);
    await expect(page.locator('script', { hasText: 'alert("xss")' })).toHaveCount(0);
    expect(dialogs).toEqual([]);
  });
}

// Review finding on #30: the recipe only inspects its own sink. A page that escapes display-name
// but renders the payload raw elsewhere via client-side innerHTML after load still passes it.
// This documents the limitation the guide now states; it is not a fix.
test('LIMITATION: recipe passes when the payload renders raw in another sink after load', async ({ page }) => {
  const payload = '<img src=x onerror=alert("xss")>';
  const dialogs: string[] = [];
  page.on('dialog', (d) => { dialogs.push(d.message()); return d.dismiss(); });
  await page.route('**/profile', (r) => r.fulfill({ contentType: 'text/html', body:
    `<header id="h"></header><p data-testid="display-name">${escape(payload)}</p>
     <script>setTimeout(() => { document.getElementById('h').innerHTML = ${JSON.stringify(payload)}; }, 300);</script>` }));
  await page.goto('/profile');
  const displayName = page.getByTestId('display-name');
  await expect(displayName).toBeAttached();
  await expect(displayName.locator('script, img, svg, iframe, object, embed, [onerror], [onload]')).toHaveCount(0);
  expect(dialogs).toEqual([]); // passes: the vulnerable header hasn't rendered yet
  await expect.poll(() => dialogs.length).toBe(1); // ...but it does fire moments later
});
