import { test, expect } from '@playwright/test';

// F-77 (review of #32): the unanchored full-URL regexes in 5 more guides blocked the app's own
// /api/segments and let the GA4 loader through. The hostname predicate fixes both.
const old = [/google-analytics|intercom|segment/, /google-analytics|segment|hotjar|mixpanel/,
  /google-analytics|segment|hotjar|intercom/, /(google-analytics|segment|hotjar|mixpanel)/];
const isAnalytics = (url: URL) =>
  /(^|\.)(google-analytics|googletagmanager|segment|hotjar|intercom|intercomcdn|mixpanel|mxpnl)\.(com|io)$/.test(url.hostname);
const ownApi = 'http://localhost:3000/api/segments';
const loader = 'https://www.googletagmanager.com/gtag/js?id=G-X';

test('OLD regexes block the app API and miss the GA4 loader', () => {
  for (const re of old) {
    expect(re.test(ownApi)).toBe(true);
    expect(re.test(loader)).toBe(false);
  }
});

test('NEW predicate leaves the app API alone and blocks the loader', () => {
  expect(isAnalytics(new URL(ownApi))).toBe(false);
  expect(isAnalytics(new URL(loader))).toBe(true);
});
