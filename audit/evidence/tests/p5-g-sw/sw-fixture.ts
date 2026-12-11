// Copied from core/service-workers-and-pwa.md after the F-59 fix.
import { test as base, BrowserContext } from '@playwright/test';

// The default context supports service workers; Playwright only supports them in Chromium
export const test = base.extend<{ swContext: BrowserContext }>({
  swContext: async ({ context, browserName }, use, testInfo) => {
    testInfo.skip(browserName !== 'chromium', 'Service workers are Chromium-only in Playwright');
    await use(context);
  },
});
export { expect } from '@playwright/test';
