import { test, expect } from '@playwright/test';

// F-22: which URL patterns actually match real analytics hosts.
const urls = [
  'https://www.google-analytics.com/collect',
  'https://api.segment.io/v1/t',
  'https://static.hotjar.com/c/hotjar.js',
  'https://api-js.mixpanel.com/track',
];
for (const [name, pattern] of [
  ['old glob {com,io}', '**/{google-analytics,segment,hotjar,intercom}.{com,io}/**'],
  ['old glob .**', '**/{segment,google-analytics,mixpanel}.**/**'],
] as const) {
  test(`OLD ${name} misses at least one analytics host`, async ({ page }) => {
    const hits: string[] = [];
    await page.route(/./, (r) => r.fulfill({ status: 599 }));
    await page.route(pattern, (r) => { hits.push(r.request().url()); return r.fulfill({ status: 204 }); });
    await page.setContent('<p>x</p>');
    for (const u of urls) await page.evaluate((u) => fetch(u, { mode: 'no-cors' }).catch(() => {}), u);
    console.log(name, "matched", hits.length, "of", urls.length);
    expect(hits.length).toBeLessThan(urls.length);
  });
}
test('NEW regex matches every analytics host', async ({ page }) => {
  const hits: string[] = [];
  await page.route(/./, (r) => r.fulfill({ status: 599 }));
  await page.route(/(google-analytics|segment|hotjar|intercom|mixpanel)\.(com|io)/, (r) => { hits.push(r.request().url()); return r.fulfill({ status: 204 }); });
  await page.setContent('<p>x</p>');
  for (const u of urls) await page.evaluate((u) => fetch(u, { mode: 'no-cors' }).catch(() => {}), u);
  expect(hits.sort()).toEqual([...urls].sort());
});
