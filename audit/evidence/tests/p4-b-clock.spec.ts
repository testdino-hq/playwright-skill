import { test, expect } from '@playwright/test';

// F-10 (clock-and-time-mocking.md). Each test pins one corrected statement.
const stopwatch = `<output>0</output><script>
  let n = 0; setInterval(() => { document.querySelector('output').textContent = String(++n); }, 1000);
</script>`;

test('setFixedTime works without install(), fixes Date and keeps timers running', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2025-03-15T10:00:00Z'));
  await page.setContent(stopwatch);
  await expect(page.locator('output')).toHaveText('2', { timeout: 5000 }); // real timers tick
  expect(await page.evaluate(() => new Date().toISOString())).toBe('2025-03-15T10:00:00.000Z');
});

test('after install() time flows and requestAnimationFrame fires without resume()', async ({ page }) => {
  await page.clock.install({ time: new Date('2025-03-15T10:00:00Z') });
  await page.setContent('<script>window.frames_ = 0; (function f(){ window.frames_++; requestAnimationFrame(f); })();</script>');
  await expect.poll(() => page.evaluate(() => (window as any).frames_)).toBeGreaterThan(5);
  expect(await page.evaluate(() => Date.now())).toBeGreaterThan(Date.parse('2025-03-15T10:00:00Z'));
});

test('pauseAt stops timers until runFor; runFor fires every tick', async ({ page }) => {
  await page.clock.install({ time: new Date('2025-03-15T09:59:00Z') });
  await page.setContent(stopwatch);
  await page.clock.pauseAt(new Date('2025-03-15T10:00:00Z'));
  const atPause = Number(await page.locator('output').textContent());
  await page.waitForTimeout(1500);
  await expect(page.locator('output')).toHaveText(String(atPause)); // paused: no ticks
  await page.clock.runFor(5000);
  await expect(page.locator('output')).toHaveText(String(atPause + 5));
});

test('fastForward fires a due interval only once', async ({ page }) => {
  await page.clock.install({ time: new Date('2025-03-15T09:59:00Z') });
  await page.setContent(stopwatch);
  await page.clock.pauseAt(new Date('2025-03-15T10:00:00Z'));
  const atPause = Number(await page.locator('output').textContent());
  await page.clock.fastForward(5000);
  await expect(page.locator('output')).toHaveText(String(atPause + 1));
});

test('resume() after pauseAt lets time flow again', async ({ page }) => {
  await page.clock.install({ time: new Date('2025-03-15T09:59:00Z') });
  await page.setContent(stopwatch);
  await page.clock.pauseAt(new Date('2025-03-15T10:00:00Z'));
  const atPause = Number(await page.locator('output').textContent());
  await page.clock.resume();
  await expect(page.locator('output')).toHaveText(String(atPause + 2), { timeout: 5000 });
});

// The new guide pattern, run verbatim against a stub /stopwatch page.
test('guide pattern: stopwatch counts every second with pauseAt + runFor', async ({ page }) => {
  await page.route('**/stopwatch', (r) => r.fulfill({ contentType: 'text/html', body: `
    <button>Start</button><button>Reset</button><span data-testid="elapsed">0</span>
    <script>let n = 0; const out = document.querySelector('span');
      document.querySelectorAll('button')[0].onclick = () => setInterval(() => out.textContent = String(++n), 1000);
      document.querySelectorAll('button')[1].onclick = () => { n = 0; out.textContent = '0'; };</script>` }));
  await page.clock.install({ time: new Date('2025-03-15T09:59:00Z') });
  await page.goto('/stopwatch');
  await page.getByRole('button', { name: 'Start' }).click();
  await page.clock.pauseAt(new Date('2025-03-15T10:00:00Z'));
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.getByTestId('elapsed')).toHaveText('0');
  await page.clock.runFor(5000);
  await expect(page.getByTestId('elapsed')).toHaveText('5');
});
