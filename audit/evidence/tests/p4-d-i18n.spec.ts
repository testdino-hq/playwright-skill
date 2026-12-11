import { test, expect } from '@playwright/test';

const fmt = (iso: string) => `<p data-testid="t"></p><script>document.querySelector('[data-testid=t]').textContent =
  new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date('${iso}'));</script>`;

// F-23: US DST began 2025-03-09, so New York is UTC-4 on 2025-03-15 and LA is UTC-7 on 2025-03-10.
for (const [tz, iso, expected, oldGuide] of [
  ['America/New_York', '2025-03-15T14:00:00Z', '10:00 AM', '9:00 AM'],
  ['Asia/Tokyo', '2025-03-15T14:00:00Z', '11:00 PM', '11:00 PM'],
  ['America/Los_Angeles', '2025-03-10T07:00:00Z', 'Mar 10', 'Mar 9'],
] as const) {
  test(`F-23: ${tz} renders ${iso} as ${expected}`, async ({ browser }) => {
    const context = await browser.newContext({ locale: 'en-US', timezoneId: tz });
    const page = await context.newPage();
    await page.setContent(fmt(iso));
    await expect(page.getByTestId('t')).toContainText(expected);
    if (oldGuide !== expected) await expect(page.getByTestId('t')).not.toContainText(oldGuide);
    await context.close();
  });
}
