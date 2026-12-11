import { test, expect, chromium, firefox, webkit, type Page } from '@playwright/test';

// F-64 follow-up: auth guides fulfilled the provider route with a 302 to the app's callback.
async function signIn(page: Page, mode: '302' | 'page') {
  await page.route('https://accounts.example-idp.com/**', (route) => {
    const cb = 'http://localhost:4321/?code=mock-code';
    return mode === '302'
      ? route.fulfill({ status: 302, headers: { location: cb } })
      : route.fulfill({ contentType: 'text/html', body: `<script>location.href = ${JSON.stringify(cb)}</script>` });
  });
  await page.goto('http://localhost:4321/');
  await page.setContent(`<a href="https://accounts.example-idp.com/o/oauth2/auth">Sign in</a>`);
  await page.getByRole('link', { name: 'Sign in' }).click();
  await page.waitForURL(/code=mock-code/, { timeout: 5000 });
}

for (const [name, type] of [['chromium', chromium], ['firefox', firefox], ['webkit', webkit]] as const) {
  for (const mode of ['302', 'page'] as const) {
    test(`${name}: ${mode} reaches the callback`, async () => {
      // WebKit: "route.fulfill: Cannot fulfill with redirect status: 302"
      test.fail(name === 'webkit' && mode === '302');
      const browser = await type.launch();
      try { await signIn(await browser.newPage(), mode); } finally { await browser.close(); }
    });
  }
}
