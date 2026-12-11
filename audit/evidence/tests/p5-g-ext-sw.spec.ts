import { test, expect, chromium } from '@playwright/test';
import path from 'node:path';

// F-66: a test can call extension service-worker functions and chrome.storage via worker.evaluate().
test('service worker functions and chrome.storage are reachable from evaluate()', async () => {
  const ext = path.join(import.meta.dirname, '..', 'p5', 'g', 'ext');
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
  });
  let [sw] = context.serviceWorkers();
  if (!sw) sw = await context.waitForEvent('serviceworker');
  expect(await sw.evaluate(() => (self as any).addBadgeCount(21))).toBe(42);
  expect(await sw.evaluate(() => chrome.storage.local.get('count'))).toEqual({ count: 21 });
  await context.close();
});
