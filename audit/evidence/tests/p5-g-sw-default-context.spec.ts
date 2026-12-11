import { test, expect } from '@playwright/test';
import http from 'node:http';
import type { AddressInfo } from 'node:net';

// F-59: the guide says service workers need launchPersistentContext. The default (non-persistent)
// context registers, activates, keeps control across navigations and serves offline.
const sw = `
self.addEventListener('install', (e) => e.waitUntil(caches.open('v1').then((c) => c.addAll(['/', '/page2'])).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request))));
`;
const html = (t: string) => `<h1>${t}</h1><script>navigator.serviceWorker.register('/sw.js')</script>`;

test('default page fixture: SW registers, controls the page, survives navigation, serves offline', async ({ page, context }) => {
  const server = http.createServer((req, res) => {
    if (req.url === '/sw.js') { res.setHeader('content-type', 'text/javascript'); return res.end(sw); }
    res.setHeader('content-type', 'text/html');
    res.end(html(req.url === '/page2' ? 'Page two' : 'Home'));
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://localhost:${(server.address() as AddressInfo).port}`;

  const swPromise = context.waitForEvent('serviceworker');
  await page.goto(base + '/');
  const worker = await swPromise;
  expect(worker.url()).toBe(base + '/sw.js');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await page.goto(base + '/page2');
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  expect(context.serviceWorkers()).toHaveLength(1);

  server.close();
  await context.setOffline(true);
  await page.goto(base + '/');
  await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible();
});
