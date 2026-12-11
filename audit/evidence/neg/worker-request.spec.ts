import { test as base } from '@playwright/test';
const test = base.extend<{}, { workerAccount: string }>({
  workerAccount: [async ({ request }, use) => { await use('x'); }, { scope: 'worker' }],
});
test('uses worker fixture', async ({ workerAccount }) => {});
