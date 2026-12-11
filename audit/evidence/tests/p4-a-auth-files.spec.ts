import { test, expect } from '@playwright/test';

// F-08: authentication.md "API-based session injection" and file-upload-download.md login helper.
test.describe('F-08 session created via API', () => {
  test('OLD: standalone request fixture session does not reach the page', async ({ page, request }) => {
    await request.get('/set-cookie');
    await page.goto('/whoami');
    await expect(page.locator('body')).toHaveText('cookie=none');
  });
  test('NEW: page.request shares the page cookie jar', async ({ page }) => {
    await page.request.get('/set-cookie');
    await page.goto('/whoami');
    await expect(page.locator('body')).toHaveText('cookie=sid=abc');
  });
  test('OLD: storageState() after a standalone request call saves no session cookie', async ({ page, request }) => {
    await request.get('/set-cookie');
    const state = await page.context().storageState();
    expect(state.cookies.map((c) => c.name)).not.toContain('sid');
  });
});

// F-09: api-testing.md says the request fixture is a clean slate with no auth.
test.describe('F-09 request fixture state', () => {
  test.use({ storageState: { cookies: [{ name: 'sid', value: 'cfg', domain: 'localhost', path: '/', expires: -1, httpOnly: false, secure: false, sameSite: 'Lax' }], origins: [] } });
  test('request fixture inherits the configured storageState', async ({ request }) => {
    expect(await (await request.get('/whoami')).text()).toBe('cookie=sid=cfg');
  });
  test('but does not share cookies the page receives later', async ({ page, request }) => {
    await page.request.get('/set-cookie'); // page context now has sid=abc
    expect(await (await request.get('/whoami')).text()).toBe('cookie=sid=cfg');
  });
});

// F-34: dispatchEvent('drop'|'dragenter', { dataTransfer: {...plain object} }).
const zone = `<div id=z style="width:200px;height:100px">drop here</div><ul id=out></ul>
<script>
  const z = document.getElementById('z');
  z.addEventListener('dragenter', (e) => { e.preventDefault(); z.classList.add('drag-active'); });
  z.addEventListener('dragover', (e) => e.preventDefault());
  z.addEventListener('drop', (e) => { e.preventDefault();
    for (const f of e.dataTransfer.files) { const li = document.createElement('li'); li.textContent = f.name; document.getElementById('out').append(li); } });
</script>`;
test.describe('F-34 dropping files', () => {
  test.beforeEach(async ({ page }) => { await page.setContent(zone); });
  test('OLD: dispatchEvent drop with a plain dataTransfer object throws', async ({ page }) => {
    const err = await page.locator('#z').dispatchEvent('drop', {
      dataTransfer: { files: [{ name: 'data.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b') }] },
    }).catch((e) => e);
    expect(err).toBeInstanceOf(Error);
  });
  test('OLD: dispatchEvent dragenter with a plain dataTransfer object throws', async ({ page }) => {
    const err = await page.locator('#z').dispatchEvent('dragenter', { dataTransfer: { types: ['Files'] } }).catch((e) => e);
    expect(err).toBeInstanceOf(Error);
  });
  test('NEW: locator.drop({ files }) delivers the file', async ({ page }) => {
    await page.locator('#z').drop({ files: { name: 'data.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b') } });
    await expect(page.locator('#out')).toHaveText('data.csv');
  });
  test('NEW: dragenter with a DataTransfer handle shows drag-over state', async ({ page }) => {
    const dataTransfer = await page.evaluateHandle(() => {
      const dt = new DataTransfer();
      dt.items.add(new File(['a,b'], 'data.csv', { type: 'text/csv' }));
      return dt;
    });
    await page.locator('#z').dispatchEvent('dragenter', { dataTransfer });
    await expect(page.locator('#z')).toHaveClass(/drag-active/);
    await page.evaluate(() => document.getElementById('z')!.addEventListener('dragleave', (e) => (e.target as Element).classList.remove('drag-active')));
    await page.locator('#z').dispatchEvent('dragleave');
    await expect(page.locator('#z')).not.toHaveClass(/drag-active/);
  });
});
