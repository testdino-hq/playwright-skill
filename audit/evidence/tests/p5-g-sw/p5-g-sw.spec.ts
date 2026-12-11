import { test, expect } from './sw-fixture';
import http from 'node:http';
import type { AddressInfo } from 'node:net';

// F-59: the guide's new swContext fixture registers a SW in Chromium and skips elsewhere.
test('swContext from the default context registers and controls the page', async ({ swContext }) => {
  const server = http.createServer((req, res) => {
    if (req.url === '/sw.js') {
      res.setHeader('content-type', 'text/javascript');
      return res.end(`self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));`);
    }
    res.setHeader('content-type', 'text/html');
    res.end(`<script>navigator.serviceWorker.register('/sw.js')</script>`);
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const page = await swContext.newPage();
  const swPromise = swContext.waitForEvent('serviceworker');
  await page.goto(`http://localhost:${(server.address() as AddressInfo).port}/`);
  await swPromise;
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  server.close();
});
