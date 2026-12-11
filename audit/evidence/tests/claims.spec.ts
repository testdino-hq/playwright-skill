import { test, expect } from '@playwright/test';

test('C1 awaiting waitForEvent(download) before the click times out', async ({ page }) => {
  await page.goto('/');
  // reproduce file-operations.md:18-19 literally
  const err = await page.waitForEvent('download', { timeout: 2000 }).then(() => null, e => e);
  expect(String(err)).toContain('Timeout');
});

test('C2 waitForResponse registered after the action misses an already-received response', async ({ page }) => {
  await page.goto('/');
  await page.locator('#load').click();
  await expect(page.locator('#out')).toHaveText('loaded');   // response has definitely arrived
  const err = await page.waitForResponse('**/api/data', { timeout: 2000 }).then(() => null, e => e);
  expect(String(err)).toContain('Timeout');
});

test('C5a unhandled alert() is auto-dismissed and the test keeps passing', async ({ page }) => {
  await page.setContent('<img src=x onerror="alert(\'xss\')"><p>after</p>');
  await expect(page.locator('p')).toHaveText('after');
});

test('C5b escaped payload innerHTML still contains "onerror"', async ({ page }) => {
  await page.setContent('<div id=n></div>');
  await page.evaluate(() => { document.getElementById('n')!.textContent = '<img src=x onerror=alert(1)>'; });
  const html = await page.locator('#n').innerHTML();
  expect(html).toContain('&lt;img');
  expect(html).toContain('onerror');
});

test('C7 standalone request fixture does not share cookies with page; page.request does', async ({ page, request }) => {
  await request.get('/set-cookie');
  await page.goto('/whoami');
  await expect(page.locator('body')).toHaveText('cookie=none');
  await page.request.get('/set-cookie');
  await page.goto('/whoami');
  await expect(page.locator('body')).toHaveText('cookie=sid=abc');
});

test('H4a setFixedTime keeps timers running', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2025-01-01T00:00:00Z'));
  await page.goto('/');
  await page.evaluate(() => setTimeout(() => ((window as any).fired = true), 100));
  await expect.poll(() => page.evaluate(() => (window as any).fired)).toBe(true);
  expect(await page.evaluate(() => new Date().toISOString())).toBe('2025-01-01T00:00:00.000Z');
});

test('H4b after install() time keeps flowing (not frozen)', async ({ page }) => {
  await page.clock.install({ time: new Date('2025-01-01T00:00:00Z') });
  await page.goto('/');
  const t1 = await page.evaluate(() => Date.now());
  await page.evaluate(() => new Promise(r => setTimeout(r, 300)));
  const t2 = await page.evaluate(() => Date.now());
  expect(t2 - t1).toBeGreaterThanOrEqual(250);
});

test('H4c fastForward fires a due interval at most once; runFor fires every tick', async ({ page }) => {
  await page.clock.install({ time: 0 });
  await page.goto('/');
  await page.clock.pauseAt(1000);
  await page.evaluate(() => { (window as any).n = 0; setInterval(() => (window as any).n++, 100); });
  await page.clock.fastForward(1000);
  const ff = await page.evaluate(() => (window as any).n);
  await page.evaluate(() => { (window as any).n = 0; });
  await page.clock.runFor(1000);
  const rf = await page.evaluate(() => (window as any).n);
  expect(ff).toBeLessThanOrEqual(1);
  expect(rf).toBe(10);
});

test('H27 the most recently registered matching route wins', async ({ page }) => {
  await page.route('**/api/data', r => r.fulfill({ body: 'first' }));
  await page.route('**/api/data', r => r.fulfill({ body: 'second' }));
  await page.goto('/api/data');
  await expect(page.locator('body')).toHaveText('second');
});

test('H14 dispatchEvent(drop) with a plain-object dataTransfer throws', async ({ page }) => {
  await page.setContent('<div id=z>drop</div>');
  const err = await page.locator('#z').dispatchEvent('drop', { dataTransfer: { files: [] } }).then(() => null, e => e);
  expect(err).not.toBeNull();
});

test('when-to-mock glob does not match real analytics hosts', async ({ page }) => {
  let globHit = false;
  await page.route('**/*', r => r.fulfill({ body: 'fallthrough' }));
  await page.route('**/{google-analytics,segment,hotjar,intercom}.{com,io}/**', r => { globHit = true; return r.fulfill({ body: 'blocked' }); });
  await page.goto('https://www.google-analytics.com/collect');
  expect(globHit).toBe(false);
});

test('multi-context:135 isVisible({timeout}) does not wait', async ({ page }) => {
  await page.setContent('<div id=x></div>');
  await page.evaluate(() => setTimeout(() => { document.getElementById('x')!.innerHTML = '<button>Authorize</button>'; }, 300));
  expect(await page.getByRole('button', { name: 'Authorize' }).isVisible({ timeout: 3000 } as any)).toBe(false);
});

test('vue.md:798 addStyleTag before goto is discarded by navigation', async ({ page }) => {
  await page.addStyleTag({ content: 'h1{color: rgb(255, 0, 0)}' });
  await page.goto('/');
  await expect(page.locator('h1')).not.toHaveCSS('color', 'rgb(255, 0, 0)');
});

test('angular.md:465 name "Admin" also matches "Administrator" (strict mode)', async ({ page }) => {
  await page.setContent('<ul role=listbox><li role=option>Admin</li><li role=option>Administrator</li></ul>');
  await expect(page.getByRole('option', { name: 'Admin' })).toHaveCount(2);
  await expect(page.getByRole('option', { name: 'Admin', exact: true })).toHaveCount(1);
});

test('browser-apis.md:543 evaluate() mock is lost after goto; addInitScript survives', async ({ page }) => {
  await page.evaluate(() => { (window as any).mocked = true; });
  await page.goto('/');
  expect(await page.evaluate(() => (window as any).mocked)).toBeUndefined();
  await page.addInitScript(() => { (window as any).mocked = true; });
  await page.goto('/');
  expect(await page.evaluate(() => (window as any).mocked)).toBe(true);
});

test('assertions-and-waiting.md:715 toHaveText(string) normalizes surrounding whitespace', async ({ page }) => {
  await page.setContent('<h1>   Dashboard   </h1>');
  await expect(page.locator('h1')).toHaveText('Dashboard');
});

test('from-cypress.md:950 toBeVisible passes for an element outside the viewport', async ({ page }) => {
  await page.setContent('<div style="height:5000px"></div><p>far</p>');
  await expect(page.locator('p')).toBeVisible();
  await expect(page.locator('p')).not.toBeInViewport();
});

test('flaky-tests.md:166 toHaveCount retries until async items appear', async ({ page }) => {
  await page.setContent('<ul></ul>');
  await page.evaluate(() => setTimeout(() => { document.querySelector('ul')!.innerHTML = '<li>a</li><li>b</li>'; }, 500));
  await expect(page.getByRole('listitem')).toHaveCount(2);
});

test('forms:993 fill() works on contenteditable', async ({ page }) => {
  await page.setContent('<div contenteditable=true id=e></div>');
  await page.locator('#e').fill('hello');
  await expect(page.locator('#e')).toHaveText('hello');
});

test('crud:309 anchored row-name regex never matches a multi-cell row', async ({ page }) => {
  await page.setContent('<table><tr><td>Wireless Keyboard</td><td>$49</td></tr></table>');
  await expect(page.getByRole('row', { name: /^Wireless Keyboard$/ })).toHaveCount(0);
});

test('mobile:1638 setViewportSize fires resize', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { (window as any).r = 0; addEventListener('resize', () => (window as any).r++); });
  await page.setViewportSize({ width: 500, height: 600 });
  await expect.poll(() => page.evaluate(() => (window as any).r)).toBeGreaterThan(0);
});

test('service-workers:326 toHaveLength(expect.any(Number)) fails', async () => {
  expect(() => expect([1, 2]).toHaveLength(expect.any(Number) as any)).toThrow();
});

test('beforeAll may use the request fixture', async () => {});
test.beforeAll(async ({ request }) => { expect(request).toBeTruthy(); });

test('F-06 fix: page.ariaSnapshot() returns roles and names as YAML', async ({ page }) => {
  await page.setContent('<button>Submit</button><a href="/x">Docs</a>');
  const snapshot = await page.ariaSnapshot();
  expect(snapshot).toContain('- button "Submit"');
  expect(snapshot).toContain('- link "Docs"');
});

test('F-01 fix: download and filechooser promises created before the click resolve', async ({ page }) => {
  await page.goto('/');
  await page.setContent('<a href="/file" download="export.csv">Export CSV</a><button onclick="document.querySelector(\'input\').click()">Choose file</button><input type="file" hidden>');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Export CSV' }).click();
  expect((await downloadPromise).suggestedFilename()).toBe('a.csv');

  const fileChooserPromise = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose file' }).click();
  await (await fileChooserPromise).setFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
});
