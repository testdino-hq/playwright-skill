import { test, expect } from '@playwright/test';

// Review of #32: the first F-22 regex tested the whole URL, so it missed the main loaders and
// blocked the app's own URL when an analytics host appeared in a query string.
const oldRe = /(google-analytics|segment|hotjar|intercom|mixpanel)\.(com|io)/;
const isAnalytics = (url: URL) =>
  /(^|\.)(google-analytics|googletagmanager|segment|hotjar|intercom|intercomcdn|mixpanel|mxpnl)\.(com|io)$/.test(url.hostname);

const analytics = [
  'https://www.googletagmanager.com/gtag/js?id=G-X', 'https://www.google-analytics.com/g/collect',
  'https://cdn.segment.com/analytics.js/v1/k/analytics.min.js', 'https://api.segment.io/v1/t',
  'https://static.hotjar.com/c/hotjar-1.js', 'https://widget.intercom.io/widget/abc',
  'https://js.intercomcdn.com/frame.js', 'https://cdn.mxpnl.com/libs/mixpanel-2-latest.min.js',
  'https://api-js.mixpanel.com/track/',
];
const own = 'https://app.example.com/login?redirect=https://intercom.com/x';

test('OLD regex misses loaders and blocks the app', () => {
  expect(analytics.filter((u) => !oldRe.test(u))).toEqual([
    'https://www.googletagmanager.com/gtag/js?id=G-X', 'https://js.intercomcdn.com/frame.js',
    'https://cdn.mxpnl.com/libs/mixpanel-2-latest.min.js',
  ]);
  expect(oldRe.test(own)).toBe(true);
});

test('NEW hostname predicate matches every analytics host and not the app', () => {
  expect(analytics.filter((u) => !isAnalytics(new URL(u)))).toEqual([]);
  expect(isAnalytics(new URL(own))).toBe(false);
});

test('NEW predicate works as a page.route matcher', async ({ page }) => {
  const blocked: string[] = [];
  await page.route(isAnalytics, (r) => { blocked.push(new URL(r.request().url()).hostname); return r.abort(); });
  await page.route('https://app.example.com/**', (r) => r.fulfill({ body: 'ok' }));
  await page.goto(own);
  await page.evaluate((urls) => Promise.all(urls.map((u) => fetch(u, { mode: 'no-cors' }).catch(() => {}))), analytics);
  expect(blocked).toHaveLength(analytics.length);
});
