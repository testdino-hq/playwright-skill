import { test, expect, type BrowserContext } from '@playwright/test';

// F-64: the rewritten multi-context-and-popups recipes, run verbatim against stub app pages.
async function stubApp(context: BrowserContext) {
  const html = (body: string) => ({ contentType: 'text/html', body });
  await context.route('http://localhost:4321/login', (r) => r.fulfill(html(
    `<button onclick="window.open('https://accounts.google.com/o/oauth2/auth?redirect_uri=http://localhost:4321/auth/callback&state=s1')">Sign in with Google</button>
     <script>addEventListener('message', (e) => { if (e.data.signedIn) location.href = '/dashboard'; });</script>`)));
  await context.route('http://localhost:4321/auth/callback*', (r) => r.fulfill(html(
    `<script>opener.postMessage({ signedIn: new URLSearchParams(location.search).get('code') === 'test-code' }, '*'); close();</script>`)));
  await context.route('http://localhost:4321/dashboard', (r) => r.fulfill(html('<h1>Dashboard</h1>')));
  await context.route('http://localhost:4321/checkout', (r) => r.fulfill(html(
    `<label>Email <input></label><button>Proceed to payment</button>
     <button onclick="window.open('https://www.paypal.com/checkoutnow?token=EC-1')">Pay with PayPal</button>
     <script>addEventListener('message', (e) => { if (e.data.paypal === 'approved') location.href = '/order/confirmation'; });</script>`)));
  await context.route('http://localhost:4321/order/confirmation', (r) => r.fulfill(html('<p>Payment successful</p>')));
}

// ---- copied from the guide ----
async function mockIdentityProvider(context: BrowserContext) {
  await context.route('**/accounts.google.com/**', (route) => {
    const url = new URL(route.request().url());
    const back = `${url.searchParams.get('redirect_uri')}?code=test-code&state=${url.searchParams.get('state')}`;
    return route.fulfill({
      contentType: 'text/html',
      body: `<h1>Mock sign-in</h1><a href=${JSON.stringify(back)}>Continue as Test User</a>`,
    });
  });
}

test('OAuth popup flow with a mocked identity provider', async ({ page, context }) => {
  await stubApp(context);
  await mockIdentityProvider(context);
  await page.goto('/login');
  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Sign in with Google' }).click();
  const oauthPopup = await popupPromise;
  const popupClosed = oauthPopup.waitForEvent('close');
  await oauthPopup.getByRole('link', { name: 'Continue as Test User' }).click();
  await popupClosed;
  await page.waitForURL('/dashboard');
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
});

test('PayPal popup checkout flow with a mocked approval page', async ({ page, context }) => {
  await stubApp(context);
  await context.route('**/www.paypal.com/checkoutnow**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<h1>Mock PayPal</h1><button onclick="window.opener.postMessage({ paypal: \'approved\' }, \'*\'); setTimeout(() => window.close())">Complete Purchase</button>',
    })
  );
  await page.goto('/checkout');
  await page.getByLabel('Email').fill('buyer@example.com');
  await page.getByRole('button', { name: 'Proceed to payment' }).click();
  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Pay with PayPal' }).click();
  const paypalPopup = await popupPromise;
  const popupClosed = paypalPopup.waitForEvent('close');
  await paypalPopup.getByRole('button', { name: 'Complete Purchase' }).click();
  await popupClosed;
  await page.waitForURL('/order/confirmation');
  await expect(page.getByText('Payment successful')).toBeVisible();
});
