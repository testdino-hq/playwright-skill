import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import http from 'node:http';
import type { AddressInfo } from 'node:net';

// Review of #33: the guide checked navigator.serviceWorker.controller right after the
// 'serviceworker' event. On a first visit the page isn't controlled yet, even with skipWaiting()
// and clients.claim(); waiting for ready and polling for the controller works.
const sw = `self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));`;

async function serve() {
  const server = http.createServer((req, res) => {
    if (req.url === '/service-worker.js') { res.setHeader('content-type', 'text/javascript'); return res.end(sw); }
    res.setHeader('content-type', 'text/html');
    res.end(`<h1>Home</h1><script>navigator.serviceWorker.register('/service-worker.js')</script>`);
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  return { server, base: `http://localhost:${(server.address() as AddressInfo).port}` };
}

async function firstVisit(page: Page, context: BrowserContext) {
  const { server, base } = await serve();
  const swPromise = context.waitForEvent('serviceworker');
  await page.goto(base + '/');
  await swPromise;
  return server;
}

test('OLD: the immediate controller check races and is often false', async ({ browser }) => {
  const results: boolean[] = [];
  for (let i = 0; i < 30; i++) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const server = await firstVisit(page, context);
    results.push(await page.evaluate(() => navigator.serviceWorker.controller !== null));
    server.close();
    await context.close();
  }
  console.log(`controlled immediately: ${results.filter(Boolean).length}/${results.length}`);
  expect(results).toContain(false);
});

test('NEW: wait for ready, then poll for the controller', async ({ page, context }) => {
  const server = await firstVisit(page, context);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  server.close();
});
