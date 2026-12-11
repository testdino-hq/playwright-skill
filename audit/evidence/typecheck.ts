import { test, devices, type Page, type Locator, type FrameLocator } from '@playwright/test';
declare const page: Page; declare const loc: Locator;
async function f() {
  // @ts-expect-error page.accessibility removed (1.57)
  await page.accessibility.snapshot();
  // @ts-expect-error mode 'summary' is not valid
  await loc.ariaSnapshot({ mode: 'summary' });
  await loc.ariaSnapshot({ mode: 'ai' });
}
