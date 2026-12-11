import { test, expect } from '@playwright/test';
import http from 'node:http';
import type { AddressInfo } from 'node:net';

// F-58: reCAPTCHA siteverify is called by the app's server with the secret key, so page.route
// never sees it; the guide's mock had no effect on verification.
test('page.route on siteverify never fires when the server verifies the token', async ({ page }) => {
  let serverVerifyCalls = 0;
  const server = http.createServer(async (req, res) => {
    if (req.url!.startsWith('/recaptcha/api/siteverify')) {
      serverVerifyCalls++;
      res.setHeader('content-type', 'application/json');
      return res.end(JSON.stringify({ success: false }));
    }
    if (req.url === '/submit') {
      const port = (server.address() as AddressInfo).port;
      const r = await fetch(`http://127.0.0.1:${port}/recaptcha/api/siteverify?secret=s&response=t`, { method: 'POST' });
      const { success } = await r.json();
      return res.end(success ? 'Message sent' : 'Verification failed');
    }
    res.setHeader('content-type', 'text/html');
    res.end(`<button onclick="fetch('/submit').then(r=>r.text()).then(t=>document.body.append(t))">Send</button>`);
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  let routeCalls = 0;
  await page.route('**/recaptcha/api/siteverify**', (route) => {
    routeCalls++;
    return route.fulfill({ json: { success: true, score: 0.9 } });
  });
  await page.goto(base);
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('Verification failed')).toBeVisible();
  expect(routeCalls).toBe(0);
  expect(serverVerifyCalls).toBe(1);
  server.close();
});
