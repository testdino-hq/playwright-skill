import { test, expect, chromium, firefox } from '@playwright/test';

// F-65: FID measures only input delay, not handler time, so a click handler that blocks the main
// thread for 300 ms still reports a "good" FID. INP (worst interaction duration) catches it.
const html = `<button id="b">Get started</button><script>
document.getElementById('b').addEventListener('click', () => { const t = performance.now(); while (performance.now() - t < 300) {} });
</script>`;

const observe = () => {
  (window as any).__v = { fid: 0, inp: 0 };
  new PerformanceObserver((list) => {
    const e = list.getEntries()[0] as any;
    if (e) (window as any).__v.fid = e.processingStart - e.startTime;
  }).observe({ type: 'first-input', buffered: true });
  new PerformanceObserver((list) => {
    for (const e of list.getEntries() as any[]) {
      if (e.interactionId) (window as any).__v.inp = Math.max((window as any).__v.inp, e.duration);
    }
  }).observe({ type: 'event', buffered: true, durationThreshold: 16 } as PerformanceObserverInit);
};

test('OLD FID check passes a 300 ms blocking click; INP catches it', async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.addInitScript(observe);
  await page.route('http://perf.test/', (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await page.goto('http://perf.test/');
  await page.getByRole('button', { name: 'Get started' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__v.inp)).toBeGreaterThan(200);
  const v = await page.evaluate(() => (window as any).__v);
  expect(v.fid).toBeLessThan(100); // the old guide's FID assertion stays green
  await browser.close();
});

test('newCDPSession throws outside Chromium', async () => {
  const browser = await firefox.launch();
  const page = await browser.newPage();
  await expect(page.context().newCDPSession(page)).rejects.toThrow(/CDP session is only available in Chromium/);
  await browser.close();
});

// The guide's new observer, copied verbatim from core/performance-testing.md.
const guideObserver = () => {
  (window as any).__webVitals = { lcp: 0, cls: 0, inp: 0 };
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (!(entry as any).hadRecentInput) {
        (window as any).__webVitals.cls += (entry as any).value;
      }
    }
  }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as any[]) {
      if (entry.interactionId) {
        (window as any).__webVitals.inp = Math.max((window as any).__webVitals.inp, entry.duration);
      }
    }
  }).observe({ type: 'event', buffered: true, durationThreshold: 16 } as PerformanceObserverInit);
};

for (const [label, ms, good] of [['fast', 0, true], ['slow', 300, false]] as const) {
  test(`NEW INP observer: ${label} handler is ${good ? 'under' : 'over'} 200 ms`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium');
    await page.addInitScript(guideObserver);
    await page.route('http://perf.test/', (r) => r.fulfill({ contentType: 'text/html', body:
      `<button id="b">Get started</button><script>document.getElementById('b').addEventListener('click', () => { const t = performance.now(); while (performance.now() - t < ${ms}) {} });</script>` }));
    await page.goto('http://perf.test/');
    await page.getByRole('button', { name: 'Get started' }).click();
    await page.waitForTimeout(500);
    const inp = await page.evaluate(() => (window as any).__webVitals.inp);
    expect(inp < 200).toBe(good);
  });
}
