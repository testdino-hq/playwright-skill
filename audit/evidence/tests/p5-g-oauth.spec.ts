import { test, expect } from '@playwright/test';

// F-64: replace real identity-provider pages with a mocked IdP page.
const IDP = 'https://idp.example.test/authorize';
const app = `<button onclick="window.open('${IDP}?redirect_uri=http://localhost:4321/auth/callback&state=s1')">Sign in with Google</button>`;

test('page.route does not cover a popup; context.route does', async ({ page, context }) => {
  let pageRouteHits = 0;
  await page.route('https://idp.example.test/**', (r) => { pageRouteHits++; return r.fulfill({ body: 'page' }); });
  await context.route('https://idp.example.test/**', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<h1>Mock IdP</h1>' }));
  await page.route('http://localhost:4321/login', (r) => r.fulfill({ contentType: 'text/html', body: app }));
  await page.goto('http://localhost:4321/login');
  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Sign in with Google' }).click();
  const popup = await popupPromise;
  await expect(popup.getByRole('heading', { name: 'Mock IdP' })).toBeVisible();
  expect(pageRouteHits).toBe(0);
});

test('mocked IdP page redirects back with code and state; the app callback finishes the popup flow', async ({ page, context }) => {
  await context.route('https://idp.example.test/**', (route) => {
    const url = new URL(route.request().url());
    const back = `${url.searchParams.get('redirect_uri')}?code=test-code&state=${url.searchParams.get('state')}`;
    return route.fulfill({ contentType: 'text/html', body: `<button onclick="location.href='${back}'">Continue as Test User</button>` });
  });
  // Stand-in for the app: the callback page tells the opener and closes (a real app's
  // backend would exchange the code with its configured, mocked, identity provider here).
  await context.route('http://localhost:4321/auth/callback*', (r) => r.fulfill({ contentType: 'text/html',
    body: `<script>opener.postMessage(location.search, '*'); window.close();</script>` }));
  await page.route('http://localhost:4321/login', (r) => r.fulfill({ contentType: 'text/html',
    body: app + `<script>addEventListener('message', (e) => { document.body.insertAdjacentHTML('beforeend', '<h1>Dashboard ' + e.data + '</h1>'); });</script>` }));
  await page.goto('http://localhost:4321/login');
  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Sign in with Google' }).click();
  const popup = await popupPromise;
  const closed = popup.waitForEvent('close');
  await popup.getByRole('button', { name: 'Continue as Test User' }).click();
  await closed;
  await expect(page.getByRole('heading', { name: 'Dashboard ?code=test-code&state=s1' })).toBeVisible();
});

test('OLD: a route fulfilled with 302 skips the callback route (WebKit rejects the 302 outright)', async ({ page, browserName }) => {
  let providerHit = false;
  let callbackHits = 0;
  let fulfillError = '';
  await page.route('https://accounts.google.test/**', async (route) => {
    providerHit = true;
    await route.fulfill({ status: 302, headers: { Location: 'http://localhost:4321/api/auth/google/callback?code=mock' } })
      .catch((e) => { fulfillError = e.message; });
  });
  await page.route('**/api/auth/google/callback*', (route) => { callbackHits++; return route.fulfill({ json: { token: 'mock-jwt-token' } }); });
  const nav = page.goto('https://accounts.google.test/o/oauth2/auth');
  if (browserName === 'webkit') {
    nav.catch(() => {}); // the navigation never completes once fulfill() is rejected
    await expect.poll(() => fulfillError).toContain('Cannot fulfill with redirect status: 302');
  } else {
    await nav;
    expect(page.url()).toContain('/api/auth/google/callback');
  }
  expect(providerHit).toBe(true);
  expect(callbackHits).toBe(0);
});

test('NEW: an IdP page that navigates (not a 302) is routed normally', async ({ page }) => {
  let callbackHits = 0;
  await page.route('https://accounts.google.test/**', (route) => route.fulfill({ contentType: 'text/html',
    body: `<script>location.replace('http://localhost:4321/auth/callback?code=test-code')</script>` }));
  await page.route('**/auth/callback*', (route) => { callbackHits++; return route.fulfill({ contentType: 'text/html', body: '<h1>Callback</h1>' }); });
  await page.goto('https://accounts.google.test/o/oauth2/auth');
  await expect(page.getByRole('heading', { name: 'Callback' })).toBeVisible();
  expect(callbackHits).toBe(1);
});
