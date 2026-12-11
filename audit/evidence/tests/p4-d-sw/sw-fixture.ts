// F-72: the guide's fixture, moved to its own module and exported.
import { test as base, chromium, BrowserContext } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import os from 'os';

export const test = base.extend<{ swContext: BrowserContext }>({
  swContext: async ({}, use) => {
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sw-profile-'));
    const context = await chromium.launchPersistentContext(userDataDir, { baseURL: 'http://localhost:4321' });
    await use(context);
    await context.close();
    fs.rmSync(userDataDir, { recursive: true, force: true });
  },
});
export { expect } from '@playwright/test';
